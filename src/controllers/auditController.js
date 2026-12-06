import { Audit } from '../models/Audit.js';
import { Conversation } from '../models/Conversation.js';
import { Violation } from '../models/Violation.js';
import { Invariant } from '../models/Invariant.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Get audit by conversation ID
 */
export const getAuditByConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const audit = await Audit.findOne({ conversationId });
    
    if (!audit) {
      throw new AppError('Audit not found for this conversation', 404);
    }

    res.json({
      success: true,
      data: audit,
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get detailed audit report
 */
export const getDetailedAuditReport = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const [audit, conversation, violations, invariants] = await Promise.all([
      Audit.findOne({ conversationId }),
      Conversation.findOne({ conversationId }),
      Violation.find({ conversationId }),
      Invariant.find({ conversationId }),
    ]);

    if (!audit) {
      throw new AppError('Audit not found', 404);
    }

    res.json({
      success: true,
      data: {
        audit,
        conversation: {
          conversationId: conversation?.conversationId,
          voiceAgentId: conversation?.voiceAgentId,
          customerId: conversation?.customerId,
          createdAt: conversation?.createdAt,
          status: conversation?.status,
          transcript: conversation?.transcript,
          messages: conversation?.messages,
        },
        violations,
        invariants,
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get all audits with pagination and filters
 */
export const getAudits = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      complianceStatus,
      riskLevel,
      startDate,
      endDate,
      voiceAgentId,
    } = req.query;

    const query = {};
    
    if (complianceStatus) {
      query.complianceStatus = complianceStatus;
    }
    
    if (riskLevel) {
      query['riskScore.classification'] = riskLevel;
    }
    
    if (voiceAgentId) {
      query.voiceAgentId = voiceAgentId;
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [audits, total] = await Promise.all([
      Audit.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Audit.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        audits,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Export audit report
 */
export const exportAuditReport = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { format = 'json' } = req.query;

    const [audit, violations, invariants] = await Promise.all([
      Audit.findOne({ conversationId }),
      Violation.find({ conversationId }),
      Invariant.find({ conversationId }),
    ]);

    if (!audit) {
      throw new AppError('Audit not found', 404);
    }

    const reportData = {
      audit,
      violations,
      invariants,
      exportedAt: new Date().toISOString(),
    };

    if (format === 'csv') {
      const csv = generateCSV(reportData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=audit-${conversationId}.csv`);
      return res.send(csv);
    }

    res.json({
      success: true,
      data: reportData,
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Search audits
 */
export const searchAudits = async (req, res, next) => {
  try {
    const { query: searchQuery, page = 1, limit = 20 } = req.query;

    if (!searchQuery) {
      throw new AppError('Search query is required', 400);
    }

    const query = {
      $or: [
        { conversationId: { $regex: searchQuery, $options: 'i' } },
        { voiceAgentId: { $regex: searchQuery, $options: 'i' } },
        { customerId: { $regex: searchQuery, $options: 'i' } },
      ],
    };

    const skip = (page - 1) * limit;

    const [audits, total] = await Promise.all([
      Audit.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Audit.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        audits,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Helper: Generate CSV
 */
function generateCSV(reportData) {
  const { audit, violations, invariants } = reportData;
  
  let csv = 'Audit Report\n\n';
  csv += `Conversation ID,${audit.conversationId}\n`;
  csv += `Risk Score,${audit.riskScore.value}\n`;
  csv += `Risk Classification,${audit.riskScore.classification}\n`;
  csv += `Compliance Status,${audit.complianceStatus}\n\n`;
  
  csv += 'Violations\n';
  csv += 'Category,Severity,Description\n';
  violations.forEach(v => {
    csv += `${v.category},${v.severity},"${v.description}"\n`;
  });
  
  csv += '\nInvariants\n';
  csv += 'Name,Status,Severity\n';
  invariants.forEach(inv => {
    csv += `"${inv.name}",${inv.status},${inv.severity}\n`;
  });
  
  return csv;
}
