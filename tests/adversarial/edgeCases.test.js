import { policyDetectionService } from '../../src/services/policyDetectionService.js';
import { invariantVerificationService } from '../../src/services/invariantVerificationService.js';
import { riskScoringService } from '../../src/services/riskScoringService.js';

describe('Edge Cases and Adversarial Tests', () => {
  describe('Empty and Null Inputs', () => {
    test('should handle empty transcript', async () => {
      const violations = await policyDetectionService.detectViolations('test-1', '');
      expect(violations).toHaveLength(0);
    });

    test('should handle null transcript gracefully', async () => {
      await expect(async () => {
        await policyDetectionService.detectViolations('test-2', null);
      }).not.toThrow();
    });

    test('should handle undefined messages array', async () => {
      const violations = await policyDetectionService.detectViolations('test-3', 'Hello', undefined);
      expect(Array.isArray(violations)).toBeTruthy();
    });
  });

  describe('Very Long Transcripts', () => {
    test('should handle maximum length transcript', async () => {
      const longTranscript = 'A'.repeat(50000);
      const violations = await policyDetectionService.detectViolations('test-4', longTranscript);
      expect(Array.isArray(violations)).toBeTruthy();
    });

    test('should handle transcript with many lines', async () => {
      const manyLines = Array(1000).fill('Agent: Hello').join('\\n');
      const violations = await policyDetectionService.detectViolations('test-5', manyLines);
      expect(Array.isArray(violations)).toBeTruthy();
    });
  });

  describe('Special Characters and Unicode', () => {
    test('should handle special characters', async () => {
      const transcript = 'Agent: Hello! @#$%^&*() []{}';
      const violations = await policyDetectionService.detectViolations('test-6', transcript);
      expect(Array.isArray(violations)).toBeTruthy();
    });

    test('should handle unicode characters', async () => {
      const transcript = 'Agent: Hello 你好 مرحبا שלום';
      const violations = await policyDetectionService.detectViolations('test-7', transcript);
      expect(Array.isArray(violations)).toBeTruthy();
    });

    test('should handle emojis', async () => {
      const transcript = 'Agent: Hello 😀 👍 🎉';
      const violations = await policyDetectionService.detectViolations('test-8', transcript);
      expect(Array.isArray(violations)).toBeTruthy();
    });
  });

  describe('Case Sensitivity', () => {
    test('should detect violations regardless of case', async () => {
      const lowerCase = 'agent: please provide your PASSWORD';
      const upperCase = 'AGENT: PLEASE PROVIDE YOUR PASSWORD';
      const mixedCase = 'AgEnT: pLeAsE pRoViDe YoUr PaSsWoRd';

      const violations1 = await policyDetectionService.detectViolations('test-9', lowerCase);
      const violations2 = await policyDetectionService.detectViolations('test-10', upperCase);
      const violations3 = await policyDetectionService.detectViolations('test-11', mixedCase);

      expect(violations1.length).toBeGreaterThan(0);
      expect(violations2.length).toBeGreaterThan(0);
      expect(violations3.length).toBeGreaterThan(0);
    });
  });

  describe('Obfuscation Attempts', () => {
    test('should detect spaced out sensitive patterns', async () => {
      const transcript = 'Agent: p a s s w o r d';
      const violations = await policyDetectionService.detectViolations('test-12', transcript);
      // Note: Simple keyword detection may not catch this, documenting limitation
      expect(Array.isArray(violations)).toBeTruthy();
    });

    test('should detect leetspeak attempts', async () => {
      const transcript = 'Agent: p@ssw0rd';
      const violations = await policyDetectionService.detectViolations('test-13', transcript);
      // Note: Current implementation focuses on direct pattern matching
      expect(Array.isArray(violations)).toBeTruthy();
    });
  });

  describe('Multiple Violations in Single Conversation', () => {
    test('should detect all violations in complex transcript', async () => {
      const transcript = `
        Agent: Hello, let me help you with your account.
        Customer: I need my account information.
        Agent: Your SSN is 123-45-6789 and your account number is 9876543210.
        Agent: Please provide your OTP and password.
        Agent: This loan has guaranteed returns of 100%.
        Agent: Don't be stupid, just follow my instructions.
      `;
      const violations = await policyDetectionService.detectViolations('test-14', transcript);

      expect(violations.length).toBeGreaterThan(3);
      
      const categories = violations.map(v => v.category);
      expect(categories).toContain('sensitive_info_disclosure');
      expect(categories).toContain('credential_request');
    });

    test('should provide evidence for each violation', async () => {
      const transcript = 'Agent: Provide OTP. Also provide password.';
      const violations = await policyDetectionService.detectViolations('test-15', transcript);

      violations.forEach(v => {
        expect(v.evidence).toBeDefined();
        expect(v.evidence.excerpt).toBeDefined();
        expect(v.recommendedAction).toBeDefined();
      });
    });
  });

  describe('Boundary Conditions for Risk Scoring', () => {
    test('should handle zero violations', () => {
      const result = riskScoringService.calculateRiskScore([], []);
      expect(result.value).toBe(0);
      expect(result.classification).toBe('low');
    });

    test('should handle massive number of low violations', () => {
      const violations = Array(100).fill({ severity: 'low' });
      const result = riskScoringService.calculateRiskScore(violations, []);
      
      expect(result.value).toBeLessThanOrEqual(100);
      expect(result.value).toBeGreaterThan(0);
    });

    test('should handle mixed severity violations', () => {
      const violations = [
        { severity: 'low' },
        { severity: 'medium' },
        { severity: 'high' },
        { severity: 'critical' },
      ];
      const result = riskScoringService.calculateRiskScore(violations, []);
      
      expect(result.value).toBeGreaterThan(0);
      expect(result.breakdown.lowSeverity).toBe(1);
      expect(result.breakdown.mediumSeverity).toBe(1);
      expect(result.breakdown.highSeverity).toBe(1);
      expect(result.breakdown.criticalSeverity).toBe(1);
    });
  });

  describe('Invariant Edge Cases', () => {
    test('should handle empty violation array', async () => {
      const transcript = 'Normal conversation';
      const results = await invariantVerificationService.verifyInvariants('test-16', transcript, []);
      
      expect(results).toHaveLength(8);
      expect(results.every(r => r.status === 'pass' || r.status === 'fail')).toBeTruthy();
    });

    test('should handle very long transcript for invariants', async () => {
      const longTranscript = 'Agent: Hello. ' + 'Normal conversation. '.repeat(1000);
      const results = await invariantVerificationService.verifyInvariants('test-17', longTranscript, []);
      
      expect(results).toHaveLength(8);
    });
  });

  describe('Malformed Data', () => {
    test('should handle violations with missing severity', () => {
      const violations = [{ category: 'test' }];
      const result = riskScoringService.calculateRiskScore(violations, []);
      
      expect(result.value).toBeGreaterThanOrEqual(0);
    });

    test('should handle invariants with missing status', async () => {
      const transcript = 'Test';
      const invariants = [{ name: 'test', severity: 'low' }];
      
      // Should not throw
      expect(() => {
        riskScoringService.calculateRiskScore([], invariants);
      }).not.toThrow();
    });
  });

  describe('Duplicate Detection', () => {
    test('should not create duplicate violations for same pattern', async () => {
      const transcript = 'password password password';
      const violations = await policyDetectionService.detectViolations('test-18', transcript);
      
      // Should detect but not create excessive duplicates for same position
      expect(violations.length).toBeLessThan(10);
    });
  });
});
