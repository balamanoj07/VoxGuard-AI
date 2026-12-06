import express from 'express';
import {
  getAuditByConversation,
  getDetailedAuditReport,
  getAudits,
  exportAuditReport,
  searchAudits,
} from '../controllers/auditController.js';

const router = express.Router();

router.get('/', getAudits);
router.get('/search', searchAudits);
router.get('/conversation/:conversationId', getAuditByConversation);
router.get('/conversation/:conversationId/detailed', getDetailedAuditReport);
router.get('/conversation/:conversationId/export', exportAuditReport);

export default router;
