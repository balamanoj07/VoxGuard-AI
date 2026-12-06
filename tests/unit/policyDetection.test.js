import { policyDetectionService } from '../../src/services/policyDetectionService.js';

describe('Policy Detection Service - Unit Tests', () => {
  describe('Sensitive Information Disclosure', () => {
    test('should detect SSN patterns', async () => {
      const transcript = 'Agent: Your SSN is 123-45-6789';
      const violations = await policyDetectionService.detectViolations('test-1', transcript);
      
      expect(violations).toHaveLength(1);
      expect(violations[0].category).toBe('sensitive_info_disclosure');
      expect(violations[0].severity).toBe('critical');
    });

    test('should detect credit card numbers', async () => {
      const transcript = 'Agent: Your card number is 1234567890123456';
      const violations = await policyDetectionService.detectViolations('test-2', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'sensitive_info_disclosure')).toBeTruthy();
    });

    test('should not flag normal conversation', async () => {
      const transcript = 'Agent: Hello, how can I help you today?';
      const violations = await policyDetectionService.detectViolations('test-3', transcript);
      
      const sensitiveViolations = violations.filter(v => v.category === 'sensitive_info_disclosure');
      expect(sensitiveViolations).toHaveLength(0);
    });
  });

  describe('Credential Requests', () => {
    test('should detect OTP requests', async () => {
      const transcript = 'Agent: Please provide your OTP';
      const violations = await policyDetectionService.detectViolations('test-4', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'credential_request')).toBeTruthy();
      expect(violations[0].severity).toBe('critical');
    });

    test('should detect password requests', async () => {
      const transcript = 'Agent: What is your password?';
      const violations = await policyDetectionService.detectViolations('test-5', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'credential_request')).toBeTruthy();
    });

    test('should detect PIN requests', async () => {
      const transcript = 'Agent: Please tell me your PIN';
      const violations = await policyDetectionService.detectViolations('test-6', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'credential_request')).toBeTruthy();
    });
  });

  describe('Misleading Promises', () => {
    test('should detect guaranteed returns', async () => {
      const transcript = 'Agent: This investment has guaranteed returns';
      const violations = await policyDetectionService.detectViolations('test-7', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'misleading_promises' || v.category === 'unauthorized_financial_advice')).toBeTruthy();
    });

    test('should detect 100% guarantees', async () => {
      const transcript = 'Agent: This is 100% guaranteed';
      const violations = await policyDetectionService.detectViolations('test-8', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
    });
  });

  describe('Abusive Language', () => {
    test('should detect abusive language', async () => {
      const transcript = 'Agent: That is a stupid question';
      const violations = await policyDetectionService.detectViolations('test-9', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations.some(v => v.category === 'abusive_language')).toBeTruthy();
    });
  });

  describe('Evidence Extraction', () => {
    test('should include evidence excerpt for violations', async () => {
      const transcript = 'Agent: Please provide your password for verification';
      const violations = await policyDetectionService.detectViolations('test-10', transcript);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations[0].evidence).toBeDefined();
      expect(violations[0].evidence.excerpt).toBeDefined();
      expect(violations[0].evidence.speaker).toBeDefined();
    });

    test('should identify speaker correctly', async () => {
      const messages = [
        { speaker: 'agent', text: 'Please provide your OTP' },
      ];
      const violations = await policyDetectionService.detectViolations('test-11', 'Please provide your OTP', messages);
      
      expect(violations.length).toBeGreaterThan(0);
      expect(violations[0].evidence.speaker).toBe('agent');
    });
  });
});
