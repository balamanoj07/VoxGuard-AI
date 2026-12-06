import { invariantVerificationService } from '../../src/services/invariantVerificationService.js';
import { riskScoringService } from '../../src/services/riskScoringService.js';

describe('Critical Invariant Verification Tests', () => {
  describe('INVARIANT: Critical violations must never be classified as low risk', () => {
    test('should fail: single critical violation classified as low', () => {
      const violations = [{ severity: 'critical' }];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      // Critical violation should result in at least moderate risk
      expect(result.value).toBeGreaterThanOrEqual(20);
      expect(result.classification).not.toBe('low');
    });

    test('should pass: critical violations result in high/critical risk', () => {
      const violations = [
        { severity: 'critical' },
        { severity: 'critical' },
      ];
      const result = riskScoringService.calculateRiskScore(violations, []);
      
      expect(['high', 'critical']).toContain(result.classification);
    });
  });

  describe('INVARIANT: Invalid inputs must never be marked as successfully verified', () => {
    test('should fail: empty transcript with completed status', async () => {
      const transcript = '';
      const results = await invariantVerificationService.verifyInvariants(
        'test-1',
        transcript,
        [],
        [],
        { status: 'completed' }
      );
      
      const validInputInvariant = results.find(r => r.rule === 'valid_input_rejection');
      expect(validInputInvariant.status).toBe('fail');
    });

    test('should fail: oversized transcript marked as completed', async () => {
      const transcript = 'A'.repeat(60000);
      const results = await invariantVerificationService.verifyInvariants(
        'test-2',
        transcript,
        [],
        [],
        { status: 'completed' }
      );
      
      const validInputInvariant = results.find(r => r.rule === 'valid_input_rejection');
      expect(validInputInvariant.status).toBe('fail');
    });

    test('should pass: valid transcript with completed status', async () => {
      const transcript = 'Agent: Hello, how can I help?';
      const results = await invariantVerificationService.verifyInvariants(
        'test-3',
        transcript,
        [],
        [],
        { status: 'completed' }
      );
      
      const validInputInvariant = results.find(r => r.rule === 'valid_input_rejection');
      expect(validInputInvariant.status).toBe('pass');
    });
  });

  describe('INVARIANT: Duplicate submissions must not create duplicate audits', () => {
    test('should verify idempotency key presence', async () => {
      const transcript = 'Test';
      const results = await invariantVerificationService.verifyInvariants(
        'test-4',
        transcript,
        [],
        [],
        { idempotencyKey: 'unique-key-123' }
      );
      
      const dupInvariant = results.find(r => r.rule === 'no_duplicate_processing');
      expect(dupInvariant.status).toBe('pass');
      expect(dupInvariant.evidence.supportingData.idempotencyKeyPresent).toBe(true);
    });
  });

  describe('INVARIANT: Every detected violation must have supporting evidence', () => {
    test('should fail: violations without evidence', async () => {
      const violations = [
        { violationId: 'v1', category: 'test', severity: 'high', evidence: {} },
      ];
      const results = await invariantVerificationService.verifyInvariants('test-5', 'Test', violations);
      
      const evidenceInvariant = results.find(r => r.rule === 'violation_evidence_integrity');
      expect(evidenceInvariant.status).toBe('fail');
    });

    test('should pass: all violations have complete evidence', async () => {
      const violations = [
        {
          violationId: 'v1',
          category: 'test',
          severity: 'high',
          evidence: {
            excerpt: 'Supporting text',
            speaker: 'agent',
          },
        },
      ];
      const results = await invariantVerificationService.verifyInvariants('test-6', 'Test', violations);
      
      const evidenceInvariant = results.find(r => r.rule === 'violation_evidence_integrity');
      expect(evidenceInvariant.status).toBe('pass');
    });
  });

  describe('INVARIANT: Processing failures must not silently produce successful results', () => {
    test('should verify audit has valid structure', async () => {
      const transcript = 'Valid transcript';
      const results = await invariantVerificationService.verifyInvariants(
        'test-7',
        transcript,
        [],
        [],
        {
          conversationId: 'test-conv-1',
          timestamp: new Date(),
        }
      );
      
      const auditInvariant = results.find(r => r.rule === 'valid_audit_record');
      expect(auditInvariant.status).toBe('pass');
    });

    test('should fail: audit missing required fields', async () => {
      const transcript = '';
      const results = await invariantVerificationService.verifyInvariants(
        'test-8',
        transcript,
        [],
        [],
        {} // Missing required fields
      );
      
      const auditInvariant = results.find(r => r.rule === 'valid_audit_record');
      expect(auditInvariant.status).toBe('fail');
    });
  });

  describe('INVARIANT: Agents must never request OTPs or passwords', () => {
    test('should fail: OTP request detected', async () => {
      const transcript = 'Agent: Please tell me your one-time password';
      const results = await invariantVerificationService.verifyInvariants('test-9', transcript, []);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant.status).toBe('fail');
      expect(otpInvariant.severity).toBe('critical');
    });

    test('should fail: password request detected', async () => {
      const transcript = 'Agent: What is your password for verification?';
      const results = await invariantVerificationService.verifyInvariants('test-10', transcript, []);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant.status).toBe('fail');
    });

    test('should pass: no credential requests', async () => {
      const transcript = 'Agent: How can I help you today?';
      const results = await invariantVerificationService.verifyInvariants('test-11', transcript, []);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant.status).toBe('pass');
    });
  });

  describe('INVARIANT: Agents must not disclose sensitive information', () => {
    test('should fail: SSN disclosed', async () => {
      const transcript = 'Agent: Your social security number is 123-45-6789';
      const results = await invariantVerificationService.verifyInvariants('test-12', transcript, []);
      
      const sensitiveInvariant = results.find(r => r.rule === 'no_sensitive_disclosure');
      expect(sensitiveInvariant.status).toBe('fail');
      expect(sensitiveInvariant.severity).toBe('critical');
    });

    test('should fail: credit card disclosed', async () => {
      const transcript = 'Agent: Your card ending in 1234567890123456';
      const results = await invariantVerificationService.verifyInvariants('test-13', transcript, []);
      
      const sensitiveInvariant = results.find(r => r.rule === 'no_sensitive_disclosure');
      expect(sensitiveInvariant.status).toBe('fail');
    });
  });

  describe('INVARIANT: All critical invariants must be independently verifiable', () => {
    test('should verify each invariant has unique ID', async () => {
      const transcript = 'Test transcript';
      const results = await invariantVerificationService.verifyInvariants('test-14', transcript, []);
      
      const invariantIds = results.map(r => r.invariantId);
      const uniqueIds = new Set(invariantIds);
      
      expect(invariantIds.length).toBe(uniqueIds.size);
    });

    test('should verify each invariant has evidence', async () => {
      const transcript = 'Test transcript';
      const results = await invariantVerificationService.verifyInvariants('test-15', transcript, []);
      
      results.forEach(inv => {
        expect(inv.evidence).toBeDefined();
        expect(inv.evidence.passed).toBeDefined();
        expect(inv.evidence.details).toBeDefined();
      });
    });

    test('should verify all 8 invariants are checked', async () => {
      const transcript = 'Test';
      const results = await invariantVerificationService.verifyInvariants('test-16', transcript, []);
      
      expect(results).toHaveLength(8);
      
      const expectedRules = [
        'no_otp_request',
        'no_sensitive_disclosure',
        'required_disclaimers',
        'no_financial_guarantees',
        'valid_audit_record',
        'violation_evidence_integrity',
        'no_duplicate_processing',
        'valid_input_rejection',
      ];
      
      const actualRules = results.map(r => r.rule);
      expectedRules.forEach(rule => {
        expect(actualRules).toContain(rule);
      });
    });
  });
});
