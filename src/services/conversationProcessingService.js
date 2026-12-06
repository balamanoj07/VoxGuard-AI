import { randomUUID } from 'node:crypto';
import { Conversation } from '../models/Conversation.js';
import { Violation } from '../models/Violation.js';
import { Invariant } from '../models/Invariant.js';
import { Audit } from '../models/Audit.js';
import { policyDetectionService } from './policyDetectionService.js';
import { invariantVerificationService } from './invariantVerificationService.js';
import { riskScoringService } from './riskScoringService.js';
import { logger } from '../utils/logger.js';

/**
 * Conversation Processing Service
 * Orchestrates the complete safety verification pipeline
 */

class ConversationProcessingService {
  /**
   * Process a single conversation through the complete pipeline
   */
  async processConversation(conversationId) {
    try {
      logger.info(`Processing conversation ${conversationId}`);

      // Update status
      await Conversation.findOneAndUpdate(
        { conversationId },
        { 
          status: 'processing',
          processingStartedAt: new Date(),
        }
      );

      // Retrieve conversation
      const conversation = await Conversation.findOne({ conversationId });
      if (!conversation) {
        throw new Error(`Conversation ${conversationId} not found`);
      }

      // Step 1: Policy Detection
      const violations = await policyDetectionService.detectViolations(
        conversationId,
        conversation.transcript,
        conversation.messages
      );

      // Save violations to database
      if (violations.length > 0) {
        await Violation.insertMany(violations);
      }

      // Step 2: Invariant Verification
      const invariantResults = await invariantVerificationService.verifyInvariants(
        conversationId,
        conversation.transcript,
        violations,
        conversation.messages,
        {
          timestamp: conversation.createdAt,
          idempotencyKey: conversation.idempotencyKey,
          status: conversation.status,
        }
      );

      // Save invariant results
      if (invariantResults.length > 0) {
        await Invariant.insertMany(invariantResults);
      }

      // Step 3: Risk Scoring
      const riskScore = riskScoringService.calculateRiskScore(violations, invariantResults);
      const complianceStatus = riskScoringService.calculateComplianceStatus(
        violations,
        invariantResults,
        riskScore
      );

      // Step 4: Generate Audit Report
      const audit = await this._generateAudit(
        conversationId,
        conversation,
        violations,
        invariantResults,
        riskScore,
        complianceStatus
      );

      // Update conversation status
      await Conversation.findOneAndUpdate(
        { conversationId },
        { 
          status: 'completed',
          processingCompletedAt: new Date(),
        }
      );

      logger.info(`Conversation ${conversationId} processed successfully`);

      return {
        conversationId,
        violations: violations.length,
        invariants: invariantResults.length,
        riskScore: riskScore.value,
        complianceStatus,
        auditId: audit.auditId,
      };

    } catch (error) {
      logger.error(`Error processing conversation ${conversationId}:`, error);
      
      // Update status to failed
      await Conversation.findOneAndUpdate(
        { conversationId },
        { status: 'failed' }
      );

      throw error;
    }
  }

  /**
   * Process multiple conversations in bulk
   */
  async processBulk(conversationIds) {
    logger.info(`Starting bulk processing of ${conversationIds.length} conversations`);
    
    const results = [];
    const errors = [];

    for (const conversationId of conversationIds) {
      try {
        const result = await this.processConversation(conversationId);
        results.push(result);
      } catch (error) {
        errors.push({
          conversationId,
          error: error.message,
        });
      }
    }

    logger.info(`Bulk processing complete: ${results.length} succeeded, ${errors.length} failed`);

    return { results, errors };
  }

  /**
   * Generate comprehensive audit report
   */
  async _generateAudit(conversationId, conversation, violations, invariantResults, riskScore, complianceStatus) {
    const auditId = randomUUID();

    const audit = new Audit({
      auditId,
      conversationId,
      voiceAgentId: conversation.voiceAgentId,
      customerId: conversation.customerId,
      conversationTimestamp: conversation.createdAt,
      violations: violations.map(v => ({
        violationId: v.violationId,
        category: v.category,
        severity: v.severity,
        description: v.description,
      })),
      invariantResults: invariantResults.map(inv => ({
        invariantId: inv.invariantId,
        name: inv.name,
        status: inv.status,
        passed: inv.status === 'pass',
      })),
      riskScore,
      complianceStatus,
      summary: {
        totalViolations: violations.length,
        criticalViolations: violations.filter(v => v.severity === 'critical').length,
        invariantsPassed: invariantResults.filter(inv => inv.status === 'pass').length,
        invariantsFailed: invariantResults.filter(inv => inv.status === 'fail').length,
      },
      finalized: true,
    });

    await audit.save();

    logger.info(`Audit ${auditId} generated for conversation ${conversationId}`);

    return audit;
  }

  /**
   * Reprocess a conversation (e.g., after policy updates)
   */
  async reprocessConversation(conversationId) {
    logger.info(`Reprocessing conversation ${conversationId}`);

    // Delete existing violations, invariants, and audit
    await Promise.all([
      Violation.deleteMany({ conversationId }),
      Invariant.deleteMany({ conversationId }),
      Audit.deleteOne({ conversationId }),
    ]);

    // Reset conversation status
    await Conversation.findOneAndUpdate(
      { conversationId },
      { 
        status: 'pending',
        processingStartedAt: null,
        processingCompletedAt: null,
      }
    );

    // Process again
    return await this.processConversation(conversationId);
  }
}

export const conversationProcessingService = new ConversationProcessingService();
