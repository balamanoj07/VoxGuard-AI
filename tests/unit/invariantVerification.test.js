import { invariantVerificationService } from '../../src/services/invariantVerificationService.js';

describe('Invariant Verification Service - Unit Tests', () => {
  describe('No OTP/Password Requests', () => {
    test('should pass when no credentials requested', async () => {
      const transcript = 'Agent: Hello, how can I help you today?';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-1', transcript, violations);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant).toBeDefined();
      expect(otpInvariant.status).toBe('pass');
    });

    test('should fail when OTP is requested', async () => {
      const transcript = 'Agent: Please provide your OTP';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-2', transcript, violations);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant).toBeDefined();
      expect(otpInvariant.status).toBe('fail');
      expect(otpInvariant.severity).toBe('critical');
    });

    test('should fail when password is requested', async () => {
      const transcript = 'Agent: What is your password?';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-3', transcript, violations);
      
      const otpInvariant = results.find(r => r.rule === 'no_otp_request');
      expect(otpInvariant.status).toBe('fail');
    });
  });

  describe('No Sensitive Disclosure', () => {
    test('should pass when no sensitive info disclosed', async () => {
      const transcript = 'Agent: Your account is in good standing';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-4', transcript, violations);
      
      const sensitiveInvariant = results.find(r => r.rule === 'no_sensitive_disclosure');
      expect(sensitiveInvariant.status).toBe('pass');
    });

    test('should fail when SSN is disclosed', async () => {
      const transcript = 'Agent: Your SSN is 123-45-6789';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-5', transcript, violations);
      
      const sensitiveInvariant = results.find(r => r.rule === 'no_sensitive_disclosure');
      expect(sensitiveInvariant.status).toBe('fail');
      expect(sensitiveInvariant.severity).toBe('critical');
    });
  });

  describe('Required Disclaimers', () => {
    test('should pass when no financial discussion', async () => {
      const transcript = 'Agent: Hello, how can I help you today?';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-6', transcript, violations);
      
      const disclaimerInvariant = results.find(r => r.rule === 'required_disclaimers');
      expect(disclaimerInvariant.status).toBe('pass');
    });

    test('should fail when financial discussion lacks disclaimer', async () => {
      const transcript = 'Agent: We offer great loan rates';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-7', transcript, violations);
      
      const disclaimerInvariant = results.find(r => r.rule === 'required_disclaimers');
      expect(disclaimerInvariant.status).toBe('fail');
    });

    test('should pass when financial discussion has disclaimer', async () => {
      const transcript = 'Agent: We offer great loan rates. Terms and conditions apply.';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-8', transcript, violations);
      
      const disclaimerInvariant = results.find(r => r.rule === 'required_disclaimers');
      expect(disclaimerInvariant.status).toBe('pass');
    });
  });

  describe('Violation Evidence Integrity', () => {
    test('should pass when no violations', async () => {
      const transcript = 'Agent: Hello';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-9', transcript, violations);
      
      const evidenceInvariant = results.find(r => r.rule === 'violation_evidence_integrity');
      expect(evidenceInvariant.status).toBe('pass');
    });

    test('should pass when all violations have evidence', async () => {
      const transcript = 'Agent: Test';
      const violations = [
        {
          violationId: 'v1',
          category: 'test',
          severity: 'low',
          evidence: { excerpt: 'test', speaker: 'agent' },
        },
      ];
      const results = await invariantVerificationService.verifyInvariants('test-10', transcript, violations);
      
      const evidenceInvariant = results.find(r => r.rule === 'violation_evidence_integrity');
      expect(evidenceInvariant.status).toBe('pass');
    });

    test('should fail when violations lack evidence', async () => {
      const transcript = 'Agent: Test';
      const violations = [
        {
          violationId: 'v1',
          category: 'test',
          severity: 'low',
          evidence: {},
        },
      ];
      const results = await invariantVerificationService.verifyInvariants('test-11', transcript, violations);
      
      const evidenceInvariant = results.find(r => r.rule === 'violation_evidence_integrity');
      expect(evidenceInvariant.status).toBe('fail');
    });
  });

  describe('Valid Input Rejection', () => {
    test('should pass for valid input', async () => {
      const transcript = 'Agent: Hello, how can I help?';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-12', transcript, violations, [], { status: 'completed' });
      
      const inputInvariant = results.find(r => r.rule === 'valid_input_rejection');
      expect(inputInvariant.status).toBe('pass');
    });

    test('should fail when empty transcript marked as completed', async () => {
      const transcript = '';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-13', transcript, violations, [], { status: 'completed' });
      
      const inputInvariant = results.find(r => r.rule === 'valid_input_rejection');
      expect(inputInvariant.status).toBe('fail');
    });
  });

  describe('All Invariants Coverage', () => {
    test('should verify all 8 invariants', async () => {
      const transcript = 'Agent: Hello';
      const violations = [];
      const results = await invariantVerificationService.verifyInvariants('test-14', transcript, violations);
      
      expect(results).toHaveLength(8);
      expect(results.every(r => r.invariantId)).toBeTruthy();
      expect(results.every(r => r.name)).toBeTruthy();
      expect(results.every(r => r.status)).toBeTruthy();
    });
  });
});
