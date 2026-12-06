import { body, param, query } from 'express-validator';

export const createConversationValidator = [
  body('voiceAgentId')
    .notEmpty()
    .withMessage('Voice agent ID is required')
    .isString()
    .withMessage('Voice agent ID must be a string'),
  
  body('customerId')
    .notEmpty()
    .withMessage('Customer ID is required')
    .isString()
    .withMessage('Customer ID must be a string'),
  
  body('transcript')
    .notEmpty()
    .withMessage('Transcript is required')
    .isString()
    .withMessage('Transcript must be a string')
    .isLength({ max: 50000 })
    .withMessage('Transcript exceeds maximum length of 50000 characters'),
  
  body('messages')
    .optional()
    .isArray()
    .withMessage('Messages must be an array'),
  
  body('messages.*.speaker')
    .if(body('messages').exists())
    .isIn(['agent', 'customer'])
    .withMessage('Speaker must be either agent or customer'),
  
  body('messages.*.text')
    .if(body('messages').exists())
    .notEmpty()
    .withMessage('Message text is required'),
  
  body('idempotencyKey')
    .optional()
    .isString()
    .withMessage('Idempotency key must be a string'),
];

export const bulkUploadValidator = [
  body('conversations')
    .isArray({ min: 1, max: 1000 })
    .withMessage('Conversations must be an array with 1-1000 items'),
];

export const conversationIdValidator = [
  param('conversationId')
    .notEmpty()
    .withMessage('Conversation ID is required'),
];

export const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('status')
    .optional()
    .isIn(['pending', 'processing', 'completed', 'failed'])
    .withMessage('Invalid status value'),
];
