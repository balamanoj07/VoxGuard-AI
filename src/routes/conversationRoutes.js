import express from 'express';
import {
  createConversation,
  bulkUpload,
  getConversation,
  getConversations,
  getConversationViolations,
  getConversationInvariants,
  reprocessConversation,
} from '../controllers/conversationController.js';
import {
  createConversationValidator,
  bulkUploadValidator,
  conversationIdValidator,
  paginationValidator,
} from '../validators/conversationValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = express.Router();

router.post(
  '/',
  createConversationValidator,
  validateRequest,
  createConversation
);

router.post(
  '/bulk',
  bulkUploadValidator,
  validateRequest,
  bulkUpload
);

router.get(
  '/',
  paginationValidator,
  validateRequest,
  getConversations
);

router.get(
  '/:conversationId',
  conversationIdValidator,
  validateRequest,
  getConversation
);

router.get(
  '/:conversationId/violations',
  conversationIdValidator,
  validateRequest,
  getConversationViolations
);

router.get(
  '/:conversationId/invariants',
  conversationIdValidator,
  validateRequest,
  getConversationInvariants
);

router.post(
  '/:conversationId/reprocess',
  conversationIdValidator,
  validateRequest,
  reprocessConversation
);

export default router;
