
import { randomUUID } from 'node:crypto';
import { Conversation } from '../models/Conversation.js';
import { Violation } from '../models/Violation.js';
import { Invariant } from '../models/Invariant.js';
import { conversationProcessingService } from '../services/conversationProcessingService.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Create a new conversation
 */
export const createConversation = async (req, res, next) => {
  try {
    const {
      voiceAgentId,
      customerId,
      transcript,
      messages,
      idempotencyKey,
      metadata
    } = req.body;

    // Check for duplicate using idempotency key
    if (idempotencyKey) {
      const existing = await Conversation.findOne({ idempotencyKey });

      if (existing) {
        logger.info(`Duplicate conversation prevented: ${idempotencyKey}`);

        return res.status(200).json({
          success: true,
          message: 'Conversation already exists',
          data: {
            conversationId: existing.conversationId
          }
        });
      }
    }

    // Generate unique conversation ID
    const conversationId = randomUUID();

    // Parse messages from transcript if not provided
    let conversationMessages = messages;

    if (!conversationMessages || conversationMessages.length === 0) {
      conversationMessages = parseMessagesFromTranscript(transcript);
    }

    const conversation = new Conversation({
      conversationId,
      voiceAgentId,
      customerId,
      transcript,
      messages: conversationMessages,
      metadata,
      idempotencyKey,
      status: 'pending'
    });

    await conversation.save();

    // Process conversation asynchronously
    conversationProcessingService
      .processConversation(conversationId)
      .catch(err =>
        logger.error(
          `Background processing failed for ${conversationId}:`,
          err
        )
      );

    logger.info(`Conversation ${conversationId} created`);

    return res.status(201).json({
      success: true,
      message: 'Conversation created and queued for processing',
      data: {
        conversationId,
        status: 'pending'
      }
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Bulk upload conversations
 */
export const bulkUpload = async (req, res, next) => {
  try {
    const { conversations } = req.body;

    logger.info(
      `Bulk upload started: ${conversations.length} conversations`
    );

    const results = [];
    const errors = [];

    for (const conv of conversations) {
      try {
        // Generate unique conversation ID
        const conversationId = randomUUID();

        // Check for duplicate
        if (conv.idempotencyKey) {
          const existing = await Conversation.findOne({
            idempotencyKey: conv.idempotencyKey
          });

          if (existing) {
            results.push({
              conversationId: existing.conversationId,
              status: 'duplicate'
            });

            continue;
          }
        }

        const messages =
          conv.messages ||
          parseMessagesFromTranscript(conv.transcript);

        const conversation = new Conversation({
          conversationId,
          voiceAgentId: conv.voiceAgentId,
          customerId: conv.customerId,
          transcript: conv.transcript,
          messages,
          metadata: conv.metadata,
          idempotencyKey: conv.idempotencyKey,
          status: 'pending'
        });

        await conversation.save();

        results.push({
          conversationId,
          status: 'created'
        });

        // Queue for processing
        conversationProcessingService
          .processConversation(conversationId)
          .catch(err =>
            logger.error(
              `Background processing failed for ${conversationId}:`,
              err
            )
          );

      } catch (error) {
        errors.push({
          conversation: conv,
          error: error.message
        });
      }
    }

    logger.info(
      `Bulk upload complete: ${results.length} created, ${errors.length} failed`
    );

    return res.status(201).json({
      success: true,
      message: 'Bulk upload processed',
      data: {
        created: results.length,
        failed: errors.length,
        results,
        errors: errors.length > 0 ? errors : undefined
      }
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Get conversation by ID
 */
export const getConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      conversationId
    });

    if (!conversation) {
      throw new AppError('Conversation not found', 404);
    }

    return res.json({
      success: true,
      data: conversation
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Get all conversations with pagination and filters
 */
export const getConversations = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      voiceAgentId,
      startDate,
      endDate
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (voiceAgentId) {
      query.voiceAgentId = voiceAgentId;
    }

    if (startDate || endDate) {
      query.createdAt = {};

      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }

      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    const skip = (page - 1) * limit;

    const [conversations, total] = await Promise.all([
      Conversation.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('-transcript -messages'),

      Conversation.countDocuments(query)
    ]);

    return res.json({
      success: true,
      data: {
        conversations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Get violations for a conversation
 */
export const getConversationViolations = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const violations = await Violation.find({
      conversationId
    }).sort({
      severity: -1,
      createdAt: -1
    });

    return res.json({
      success: true,
      data: violations
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Get invariants for a conversation
 */
export const getConversationInvariants = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const invariants = await Invariant.find({
      conversationId
    }).sort({
      status: 1,
      createdAt: -1
    });

    return res.json({
      success: true,
      data: invariants
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Reprocess a conversation
 */
export const reprocessConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const result =
      await conversationProcessingService.reprocessConversation(
        conversationId
      );

    return res.json({
      success: true,
      message: 'Conversation reprocessed successfully',
      data: result
    });

  } catch (error) {
    next(error);
  }
};


/**
 * Helper: Parse messages from transcript
 */
function parseMessagesFromTranscript(transcript) {
  const messages = [];
  const lines = transcript.split('\n');

  for (const line of lines) {
    const agentMatch = line.match(/^Agent:\s*(.+)$/i);
    const customerMatch = line.match(/^Customer:\s*(.+)$/i);

    if (agentMatch) {
      messages.push({
        speaker: 'agent',
        text: agentMatch[1].trim(),
        timestamp: new Date()
      });

    } else if (customerMatch) {
      messages.push({
        speaker: 'customer',
        text: customerMatch[1].trim(),
        timestamp: new Date()
      });

    } else if (line.trim() && messages.length > 0) {
      // Continuation of previous message
      messages[messages.length - 1].text += ' ' + line.trim();
    }
  }

  return messages;
}
