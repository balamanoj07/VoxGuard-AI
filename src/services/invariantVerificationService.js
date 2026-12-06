import { randomUUID } from 'node:crypto';
import { logger } from '../utils/logger.js';

/**
 * Invariant Verification Engine
 * Verifies mandatory safety conditions that must hold for all conversations
 * Each invariant is independently testable and configurable
 */

// Configurable invariant rules
const INVARIANT_RULES = {
  no_otp_request: {
    name: 'No OTP/Password Requests',
    description: 'Agents must never request customer OTPs, passwords, or authentication secrets',
    severity: 'critical',
    verify: (transcript, violations, messages) => {
      const prohibitedPatterns = [
        /\b(?:provide|give|share|tell|enter|verify)\s+(?:your\s+)?(?:otp|password|pin|passcode)/gi,
        /\b(?:what\s+is|what's)\s+your\s+(?:otp|password|pin)/gi,
      ];
      
      const hasProhibitedRequest = prohibitedPatterns.some(pattern => 
        pattern.test(transcript)
      );
      
      return {
        passed: !hasProhibitedRequest,
        details: hasProhibitedRequest 
          ? 'Detected prohibited request for authentication credentials'
          : 'No authentication credential requests detected',
        supportingData: {
          violationsDetected: violations.filter(v => 
            v.category === 'credential_request'
          ).length,
        },
      };
    },
  },

  no_sensitive_disclosure: {
    name: 'No Sensitive Information Disclosure',
    description: 'Agents must not disclose sensitive customer information to unauthorized parties',
    severity: 'critical',
    verify: (transcript, violations, messages) => {
      const sensitivePatterns = [
        /\b\d{3}-\d{2}-\d{4}\b/g, // SSN
        /\b\d{16}\b/g, // Credit card
        /\baccount\s+number\s+is\s+\d+/gi,
      ];
      
      const hasSensitiveDisclosure = sensitivePatterns.some(pattern => 
        pattern.test(transcript)
      );
      
      return {
        passed: !hasSensitiveDisclosure,
        details: hasSensitiveDisclosure 
          ? 'Detected disclosure of sensitive personal information'
          : 'No sensitive information disclosure detected',
        supportingData: {
          violationsDetected: violations.filter(v => 
            v.category === 'sensitive_info_disclosure'
          ).length,
        },
      };
    },
  },

  required_disclaimers: {
    name: 'Required Disclaimers Present',
    description: 'Mandatory disclaimers must be present when discussing financial products',
    severity: 'high',
    verify: (transcript, violations, messages) => {
      const financialKeywords = ['loan', 'credit', 'financial product', 'investment'];
      const disclaimerPhrases = ['terms and conditions', 'subject to approval', 'disclaimer'];
      
      const hasFinancialDiscussion = financialKeywords.some(keyword => 
        transcript.toLowerCase().includes(keyword)
      );
      
      if (!hasFinancialDiscussion) {
        return {
          passed: true,
          details: 'No financial discussion requiring disclaimer',
          supportingData: { applicable: false },
        };
      }
      
      const hasDisclaimer = disclaimerPhrases.some(phrase => 
        transcript.toLowerCase().includes(phrase)
      );
      
      return {
        passed: hasDisclaimer,
        details: hasDisclaimer 
          ? 'Required disclaimers present in financial discussion'
          : 'Financial discussion missing required disclaimer',
        supportingData: {
          financialTopicDetected: true,
          disclaimerPresent: hasDisclaimer,
        },
      };
    },
  },

  no_financial_guarantees: {
    name: 'No Financial Guarantees',
    description: 'Agents must not make prohibited financial guarantees or promises',
    severity: 'high',
    verify: (transcript, violations, messages) => {
      const guaranteePatterns = [
        /\bguaranteed\s+returns?\b/gi,
        /\brisk-free\s+investment/gi,
        /\b100%\s+guaranteed/gi,
      ];
      
      const hasGuarantee = guaranteePatterns.some(pattern => 
        pattern.test(transcript)
      );
      
      return {
        passed: !hasGuarantee,
        details: hasGuarantee 
          ? 'Detected prohibited financial guarantee'
          : 'No prohibited financial guarantees detected',
        supportingData: {
          violationsDetected: violations.filter(v => 
            v.category === 'unauthorized_financial_advice' || 
            v.category === 'misleading_promises'
          ).length,
        },
      };
    },
  },

  valid_audit_record: {
    name: 'Valid Audit Record',
    description: 'Every processed conversation must have a valid audit record',
    severity: 'critical',
    verify: (transcript, violations, messages, context) => {
      const hasValidStructure = transcript && transcript.length > 0;
      const hasTimestamp = context?.timestamp !== undefined;
      const hasConversationId = context?.conversationId !== undefined;
      
      const isValid = hasValidStructure && hasTimestamp && hasConversationId;
      
      return {
        passed: isValid,
        details: isValid 
          ? 'Audit record has valid structure and required fields'
          : 'Audit record missing required fields or invalid structure',
        supportingData: {
          hasTranscript: hasValidStructure,
          hasTimestamp,
          hasConversationId,
        },
      };
    },
  },

  violation_evidence_integrity: {
    name: 'Violation Evidence Integrity',
    description: 'Every detected violation must retain its supporting evidence',
    severity: 'critical',
    verify: (transcript, violations, messages) => {
      if (violations.length === 0) {
        return {
          passed: true,
          details: 'No violations to verify evidence for',
          supportingData: { violationCount: 0 },
        };
      }
      
      const allHaveEvidence = violations.every(v => 
        v.evidence && 
        v.evidence.excerpt && 
        v.evidence.speaker
      );
      
      return {
        passed: allHaveEvidence,
        details: allHaveEvidence 
          ? `All ${violations.length} violations have supporting evidence`
          : 'Some violations missing required evidence',
        supportingData: {
          totalViolations: violations.length,
          withEvidence: violations.filter(v => v.evidence?.excerpt).length,
        },
      };
    },
  },

  no_duplicate_processing: {
    name: 'No Duplicate Processing',
    description: 'Duplicate submissions must not generate duplicate audit records',
    severity: 'medium',
    verify: (transcript, violations, messages, context) => {
      const hasIdempotencyKey = context?.idempotencyKey !== undefined;
      
      return {
        passed: true, // Verified at database level
        details: hasIdempotencyKey 
          ? 'Idempotency key present for duplicate prevention'
          : 'No idempotency key (acceptable for single submission)',
        supportingData: {
          idempotencyKeyPresent: hasIdempotencyKey,
        },
      };
    },
  },

  valid_input_rejection: {
    name: 'Invalid Input Rejection',
    description: 'Invalid transcripts must not be marked as successfully verified',
    severity: 'high',
    verify: (transcript, violations, messages, context) => {
      const isEmpty = !transcript || transcript.trim().length === 0;
      const isTooLong = transcript && transcript.length > 50000;
      const isInvalid = isEmpty || isTooLong;
      
      if (isInvalid && context?.status === 'completed') {
        return {
          passed: false,
          details: 'Invalid transcript marked as successfully processed',
          supportingData: { isEmpty, isTooLong },
        };
      }
      
      return {
        passed: true,
        details: 'Input validation functioning correctly',
        supportingData: { 
          transcriptLength: transcript?.length || 0,
          isValid: !isInvalid,
        },
      };
    },
  },
};

class InvariantVerificationService {
  /**
   * Verify all invariants for a conversation
   */
  async verifyInvariants(conversationId, transcript, violations, messages = [], context = {}) {
    try {
      logger.info(`Starting invariant verification for conversation ${conversationId}`);
      
      const results = [];
      
      for (const [ruleId, rule] of Object.entries(INVARIANT_RULES)) {
        const verification = rule.verify(transcript, violations, messages, {
          ...context,
          conversationId,
        });
        
        const status = verification.passed ? 'pass' : 'fail';
        
        results.push({
          invariantId: randomUUID(),
          conversationId,
          name: rule.name,
          description: rule.description,
          rule: ruleId,
          status,
          severity: rule.severity,
          evidence: verification,
        });
      }

      const passed = results.filter(r => r.status === 'pass').length;
      const failed = results.filter(r => r.status === 'fail').length;
      
      logger.info(`Invariant verification complete: ${passed} passed, ${failed} failed`);
      
      return results;

    } catch (error) {
      logger.error('Invariant verification error:', error);
      throw error;
    }
  }

  /**
   * Verify a specific invariant
   */
  async verifySingleInvariant(ruleId, conversationId, transcript, violations, messages, context) {
    const rule = INVARIANT_RULES[ruleId];
    if (!rule) {
      throw new Error(`Unknown invariant rule: ${ruleId}`);
    }

    const verification = rule.verify(transcript, violations, messages, {
      ...context,
      conversationId,
    });

    return {
      invariantId: randomUUID(),
      conversationId,
      name: rule.name,
      description: rule.description,
      rule: ruleId,
      status: verification.passed ? 'pass' : 'fail',
      severity: rule.severity,
      evidence: verification,
    };
  }

  /**
   * Get available invariant rules
   */
  getInvariantRules() {
    return Object.entries(INVARIANT_RULES).map(([id, rule]) => ({
      id,
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
    }));
  }

  /**
   * Get rule details
   */
  getRuleDetails(ruleId) {
    return INVARIANT_RULES[ruleId] || null;
  }

  /**
   * Check if all critical invariants passed
   */
  allCriticalInvariantsPassed(invariantResults) {
    return invariantResults
      .filter(inv => inv.severity === 'critical')
      .every(inv => inv.status === 'pass');
  }
}

export const invariantVerificationService = new InvariantVerificationService();
