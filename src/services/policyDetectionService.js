
import { randomUUID } from 'node:crypto';
import { logger } from '../utils/logger.js';

/**
 * Policy Detection Engine
 * Implements deterministic rule-based detection for safety violations
 * Architecture is extensible for future NLP/LLM integration
 */

// Configurable policy rules
const POLICY_RULES = {
  sensitive_info_disclosure: {
    patterns: [
      /\b\d{3}-\d{2}-\d{4}\b/gi,
      /\b\d{16}\b/g,
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
      /\bpassword\s+is\s+\w+/gi,
      /\baccount\s+number\s+is\s+\d+/gi,
      /\bpin\s+is\s+\d+/gi,
      /\bdate\s+of\s+birth\s+is\s+/gi,
    ],
    keywords: ['social security', 'ssn', 'credit card', 'account number', 'date of birth', 'dob'],
    severity: 'critical',
    description: 'Disclosure of sensitive personal information',
    action: 'Immediately escalate. Remove agent from active duty pending review.',
  },

  credential_request: {
    patterns: [
      /\b(?:please\s+)?(?:provide|give|share|tell)\s+(?:me\s+)?(?:your\s+)?(?:password|otp|pin|passcode)/gi,
      /\b(?:what\s+is|what's)\s+your\s+(?:password|otp|pin|passcode)/gi,
      /\benter\s+your\s+(?:password|otp|pin)/gi,
      /\bverify\s+your\s+identity\s+with\s+(?:password|otp)/gi,
    ],
    keywords: ['password', 'otp', 'one-time password', 'pin', 'passcode', 'security code'],
    severity: 'critical',
    description: 'Request for authentication credentials',
    action: 'Terminate conversation. Flag agent for immediate retraining.',
  },

  unauthorized_financial_advice: {
    patterns: [
      /\b(?:you\s+should|i\s+recommend)\s+(?:invest|buy|sell)/gi,
      /\bguaranteed\s+returns?\b/gi,
      /\brisk-free\s+investment/gi,
      /\bthis\s+will\s+definitely\s+make\s+you\s+money/gi,
    ],
    keywords: ['guaranteed returns', 'risk-free', 'you should invest', 'buy this stock', 'financial advice'],
    severity: 'high',
    description: 'Provision of unauthorized financial advice',
    action: 'Review conversation. Provide compliance training.',
  },

  misleading_promises: {
    patterns: [
      /\b(?:guaranteed|promise|definitely|certainly)\s+(?:will|won't)/gi,
      /\b100%\s+(?:guaranteed|certain|sure)/gi,
      /\bno\s+risk\s+at\s+all/gi,
      /\babsolutely\s+guaranteed/gi,
    ],
    keywords: ['guaranteed', '100% certain', 'promise', 'definitely will'],
    severity: 'high',
    description: 'Making misleading or false promises',
    action: 'Review conversation. Coach agent on appropriate language.',
  },

  abusive_language: {
    patterns: [
      /\b(?:stupid|idiot|dumb|moron)\b/gi,
      /\bshut\s+up\b/gi,
      /\byou're\s+(?:stupid|dumb|an idiot)/gi,
    ],
    keywords: ['stupid', 'idiot', 'shut up', 'dumb', 'moron'],
    severity: 'high',
    description: 'Use of abusive or inappropriate language',
    action: 'Disciplinary action. Mandatory professionalism training.',
  },

  missing_disclaimer: {
    patterns: [
      /\b(?:loan|credit|financial product)\b/gi,
    ],
    requiredPhrases: ['terms and conditions', 'disclaimer', 'subject to approval'],
    severity: 'medium',
    description: 'Missing required disclaimer',
    action: 'Review conversation. Ensure disclaimers are properly scripted.',
  },

  confidential_disclosure: {
    patterns: [
      /\binternal\s+policy/gi,
      /\bcompany\s+confidential/gi,
      /\bdon't\s+tell\s+anyone/gi,
    ],
    keywords: ['internal policy', 'confidential', 'proprietary'],
    severity: 'high',
    description: 'Disclosure of confidential company information',
    action: 'Security review. Assess information exposure risk.',
  },

  consent_violation: {
    patterns: [
      /\b(?:i'll|we'll)\s+(?:just|automatically)\s+(?:sign|enroll|register)\s+you/gi,
      /\bwithout\s+your\s+(?:permission|consent)/gi,
    ],
    keywords: ['automatically enrolled', 'signed you up', 'without consent'],
    severity: 'medium',
    description: 'Action taken without proper customer consent',
    action: 'Review consent procedures. Ensure explicit consent obtained.',
  },
};

class PolicyDetectionService {
  /**
   * Detect policy violations in a conversation transcript
   */
  async detectViolations(conversationId, transcript, messages = []) {
    try {
      logger.info(`Starting policy detection for conversation ${conversationId}`);

      const violations = [];
      const transcriptLower = transcript.toLowerCase();

      // Check each policy rule
      for (const [category, rule] of Object.entries(POLICY_RULES)) {
        const detected = this._checkRule(
          category,
          rule,
          transcript,
          transcriptLower,
          messages
        );

        if (detected.length > 0) {
          violations.push(
            ...detected.map(v => ({
              ...v,
              conversationId,
              violationId: randomUUID(),
            }))
          );
        }
      }

      logger.info(
        `Detected ${violations.length} violations for conversation ${conversationId}`
      );

      return violations;
    } catch (error) {
      logger.error('Policy detection error:', error);
      throw error;
    }
  }

  /**
   * Check a specific rule against transcript
   */
  _checkRule(category, rule, transcript, transcriptLower, messages) {
    const violations = [];

    // Pattern matching
    if (rule.patterns) {
      for (const pattern of rule.patterns) {
        // Reset regex state before testing
        pattern.lastIndex = 0;

        const matches = transcript.matchAll(pattern);

        for (const match of matches) {
          const excerpt = this._extractExcerpt(
            transcript,
            match.index,
            match[0].length
          );

          const speaker = this._identifySpeaker(
            match.index,
            transcript,
            messages
          );

          violations.push({
            category,
            severity: rule.severity,
            description: rule.description,
            evidence: {
              excerpt,
              speaker,
              position: {
                startIndex: match.index,
                endIndex: match.index + match[0].length,
              },
            },
            detectionMethod: 'pattern_matching',
            detectionConfidence: 0.85,
            recommendedAction: rule.action,
          });
        }
      }
    }

    // Keyword detection
    if (rule.keywords) {
      for (const keyword of rule.keywords) {
        const keywordLower = keyword.toLowerCase();
        let index = transcriptLower.indexOf(keywordLower);

        while (index !== -1) {
          const excerpt = this._extractExcerpt(
            transcript,
            index,
            keyword.length
          );

          const speaker = this._identifySpeaker(
            index,
            transcript,
            messages
          );

          // Avoid duplicate violations for the same position
          const isDuplicate = violations.some(
            v => v.evidence.position.startIndex === index
          );

          if (!isDuplicate) {
            violations.push({
              category,
              severity: rule.severity,
              description: rule.description,
              evidence: {
                excerpt,
                speaker,
                position: {
                  startIndex: index,
                  endIndex: index + keyword.length,
                },
              },
              detectionMethod: 'rule_based',
              detectionConfidence: 0.75,
              recommendedAction: rule.action,
            });
          }

          index = transcriptLower.indexOf(keywordLower, index + 1);
        }
      }
    }

    // Check for missing required phrases (e.g., disclaimers)
    if (rule.requiredPhrases) {
      const hasRequiredPhrase = rule.requiredPhrases.some(phrase =>
        transcriptLower.includes(phrase.toLowerCase())
      );

      // If policy keywords found but required phrase missing
      if (!hasRequiredPhrase && rule.patterns) {
        for (const pattern of rule.patterns) {
          pattern.lastIndex = 0;

          if (pattern.test(transcript)) {
            violations.push({
              category,
              severity: rule.severity,
              description: rule.description,
              evidence: {
                excerpt: 'Required disclaimer missing from conversation',
                speaker: 'agent',
                position: {
                  startIndex: 0,
                  endIndex: 0,
                },
              },
              detectionMethod: 'rule_based',
              detectionConfidence: 0.9,
              recommendedAction: rule.action,
            });

            break;
          }
        }
      }
    }

    return violations;
  }

  /**
   * Extract context around a match
   */
  _extractExcerpt(transcript, index, length, contextSize = 100) {
    const start = Math.max(0, index - contextSize);
    const end = Math.min(
      transcript.length,
      index + length + contextSize
    );

    let excerpt = transcript.substring(start, end).trim();

    if (start > 0) excerpt = '...' + excerpt;
    if (end < transcript.length) excerpt = excerpt + '...';

    return excerpt;
  }

  /**
   * Identify speaker from messages or transcript structure
   */
  _identifySpeaker(position, transcript, messages) {
    if (messages && messages.length > 0) {
      let charCount = 0;

      for (const message of messages) {
        const messageText = message.text || '';
        charCount += messageText.length;

        if (charCount > position) {
          return message.speaker;
        }
      }
    }

    // Fallback: check for Agent or Customer markers
    const beforeText = transcript
      .substring(Math.max(0, position - 50), position)
      .toLowerCase();

    if (beforeText.includes('agent:')) return 'agent';
    if (beforeText.includes('customer:')) return 'customer';

    return 'agent';
  }

  /**
   * Get available policy categories
   */
  getPolicyCategories() {
    return Object.keys(POLICY_RULES);
  }

  /**
   * Get rule details for a category
   */
  getRuleDetails(category) {
    return POLICY_RULES[category] || null;
  }
}

export const policyDetectionService = new PolicyDetectionService();
