import express from 'express';
import {
  getDashboardAnalytics,
  getViolationTrends,
  getViolationCategoryDistribution,
  getRiskTrends,
  getAgentPerformance,
  getRecentAudits,
} from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/dashboard', getDashboardAnalytics);
router.get('/violations/trends', getViolationTrends);
router.get('/violations/distribution', getViolationCategoryDistribution);
router.get('/risk/trends', getRiskTrends);
router.get('/agents/performance', getAgentPerformance);
router.get('/audits/recent', getRecentAudits);

export default router;
