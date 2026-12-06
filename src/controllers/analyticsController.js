import { Conversation } from '../models/Conversation.js';
import { Violation } from '../models/Violation.js';
import { Invariant } from '../models/Invariant.js';
import { Audit } from '../models/Audit.js';

/**
 * Get dashboard analytics
 */
export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.createdAt = {};
      if (startDate) dateQuery.createdAt.$gte = new Date(startDate);
      if (endDate) dateQuery.createdAt.$lte = new Date(endDate);
    }

    // Aggregate stats
    const [
      totalConversations,
      completedConversations,
      totalViolations,
      criticalViolations,
      totalAudits,
      complianceStats,
      riskStats,
      avgRiskScore,
      invariantStats,
    ] = await Promise.all([
      Conversation.countDocuments(dateQuery),
      Conversation.countDocuments({ ...dateQuery, status: 'completed' }),
      Violation.countDocuments(dateQuery),
      Violation.countDocuments({ ...dateQuery, severity: 'critical' }),
      Audit.countDocuments(dateQuery),
      Audit.aggregate([
        { $match: dateQuery },
        { $group: { _id: '$complianceStatus', count: { $sum: 1 } } },
      ]),
      Audit.aggregate([
        { $match: dateQuery },
        { $group: { _id: '$riskScore.classification', count: { $sum: 1 } } },
      ]),
      Audit.aggregate([
        { $match: dateQuery },
        { $group: { _id: null, avgScore: { $avg: '$riskScore.value' } } },
      ]),
      Invariant.aggregate([
        { $match: dateQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    // Calculate compliance percentage - only use completed audits
    const compliantCount = complianceStats.find(s => s._id === 'compliant')?.count || 0;
    const compliancePercentage = totalAudits > 0 
      ? Math.round((compliantCount / totalAudits) * 100) 
      : 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalConversations,
          completedConversations,
          totalViolations,
          criticalViolations,
          totalAudits,
          compliancePercentage,
          avgRiskScore: avgRiskScore[0]?.avgScore?.toFixed(2) || 0,
        },
        complianceDistribution: complianceStats.map(s => ({
          status: s._id,
          count: s.count,
        })),
        riskDistribution: riskStats.map(s => ({
          level: s._id,
          count: s.count,
        })),
        invariantStats: invariantStats.map(s => ({
          status: s._id,
          count: s.count,
        })),
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get violation trends
 */
export const getViolationTrends = async (req, res, next) => {
  try {
    const { days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const trends = await Violation.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            category: '$category',
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.date': 1 },
      },
    ]);

    res.json({
      success: true,
      data: trends,
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get violation category distribution
 */
export const getViolationCategoryDistribution = async (req, res, next) => {
  try {
    const distribution = await Violation.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    res.json({
      success: true,
      data: distribution.map(d => ({
        category: d._id,
        count: d.count,
      })),
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get risk trends over time
 */
export const getRiskTrends = async (req, res, next) => {
  try {
    const { days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const trends = await Audit.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            classification: '$riskScore.classification',
          },
          count: { $sum: 1 },
          avgScore: { $avg: '$riskScore.value' },
        },
      },
      {
        $sort: { '_id.date': 1 },
      },
    ]);

    res.json({
      success: true,
      data: trends,
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get agent performance
 */
export const getAgentPerformance = async (req, res, next) => {
  try {
    const performance = await Audit.aggregate([
      {
        $group: {
          _id: '$voiceAgentId',
          totalConversations: { $sum: 1 },
          avgRiskScore: { $avg: '$riskScore.value' },
          totalViolations: { $sum: '$summary.totalViolations' },
          criticalViolations: { $sum: '$summary.criticalViolations' },
          compliantCount: {
            $sum: { $cond: [{ $eq: ['$complianceStatus', 'compliant'] }, 1, 0] },
          },
        },
      },
      {
        $addFields: {
          complianceRate: {
            $multiply: [
              { $divide: ['$compliantCount', '$totalConversations'] },
              100,
            ],
          },
        },
      },
      {
        $sort: { avgRiskScore: -1 },
      },
    ]);

    res.json({
      success: true,
      data: performance.map(p => ({
        agentId: p._id,
        totalConversations: p.totalConversations,
        avgRiskScore: parseFloat(p.avgRiskScore.toFixed(2)),
        totalViolations: p.totalViolations,
        criticalViolations: p.criticalViolations,
        complianceRate: parseFloat(p.complianceRate.toFixed(2)),
      })),
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get recent audits
 */
export const getRecentAudits = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const audits = await Audit.find()
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .select('auditId conversationId voiceAgentId riskScore complianceStatus createdAt summary');

    res.json({
      success: true,
      data: audits,
    });

  } catch (error) {
    next(error);
  }
};
