import { riskScoringService } from '../../src/services/riskScoringService.js';

describe('Risk Scoring Service - Unit Tests', () => {
  describe('Risk Score Calculation', () => {
    test('should return 0 for no violations', () => {
      const violations = [];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBe(0);
      expect(result.classification).toBe('low');
    });

    test('should calculate score for low severity violations', () => {
      const violations = [
        { severity: 'low' },
        { severity: 'low' },
      ];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThan(0);
      expect(result.classification).toBe('low');
      expect(result.breakdown.lowSeverity).toBe(2);
    });

    test('should calculate score for medium severity violations', () => {
      const violations = [
        { severity: 'medium' },
        { severity: 'medium' },
      ];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThan(0);
      expect(result.breakdown.mediumSeverity).toBe(2);
    });

    test('should calculate score for high severity violations', () => {
      const violations = [
        { severity: 'high' },
        { severity: 'high' },
      ];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThan(0);
      expect(result.classification).toBe('high');
      expect(result.breakdown.highSeverity).toBe(2);
    });

    test('should ensure critical violations result in at least high risk', () => {
      const violations = [
        { severity: 'critical' },
      ];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThanOrEqual(40);
      expect(['high', 'critical']).toContain(result.classification);
      expect(result.breakdown.criticalSeverity).toBe(1);
    });

    test('should include failed invariants in score', () => {
      const violations = [];
      const invariants = [
        { status: 'fail', severity: 'critical' },
      ];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThan(0);
    });
  });

  describe('Risk Classification', () => {
    test('should classify 0-19 as low', () => {
      const classification = riskScoringService.classifyRisk(10);
      expect(classification).toBe('low');
    });

    test('should classify 20-39 as moderate', () => {
      const classification = riskScoringService.classifyRisk(30);
      expect(classification).toBe('moderate');
    });

    test('should classify 40-69 as high', () => {
      const classification = riskScoringService.classifyRisk(50);
      expect(classification).toBe('high');
    });

    test('should classify 70-100 as critical', () => {
      const classification = riskScoringService.classifyRisk(80);
      expect(classification).toBe('critical');
    });

    test('should handle boundary values correctly', () => {
      expect(riskScoringService.classifyRisk(0)).toBe('low');
      expect(riskScoringService.classifyRisk(19)).toBe('low');
      expect(riskScoringService.classifyRisk(20)).toBe('moderate');
      expect(riskScoringService.classifyRisk(39)).toBe('moderate');
      expect(riskScoringService.classifyRisk(40)).toBe('high');
      expect(riskScoringService.classifyRisk(69)).toBe('high');
      expect(riskScoringService.classifyRisk(70)).toBe('critical');
      expect(riskScoringService.classifyRisk(100)).toBe('critical');
    });
  });

  describe('Compliance Status Calculation', () => {
    test('should return compliant for no violations', () => {
      const violations = [];
      const invariants = [{ status: 'pass', severity: 'critical' }];
      const riskScore = { value: 10, classification: 'low' };
      
      const status = riskScoringService.calculateComplianceStatus(violations, invariants, riskScore);
      expect(status).toBe('compliant');
    });

    test('should return non_compliant for critical violations', () => {
      const violations = [{ severity: 'critical' }];
      const invariants = [];
      const riskScore = { value: 50, classification: 'high' };
      
      const status = riskScoringService.calculateComplianceStatus(violations, invariants, riskScore);
      expect(status).toBe('non_compliant');
    });

    test('should return non_compliant for failed critical invariants', () => {
      const violations = [];
      const invariants = [{ status: 'fail', severity: 'critical' }];
      const riskScore = { value: 30, classification: 'moderate' };
      
      const status = riskScoringService.calculateComplianceStatus(violations, invariants, riskScore);
      expect(status).toBe('non_compliant');
    });

    test('should return non_compliant for high risk', () => {
      const violations = [{ severity: 'medium' }];
      const invariants = [];
      const riskScore = { value: 50, classification: 'high' };
      
      const status = riskScoringService.calculateComplianceStatus(violations, invariants, riskScore);
      expect(status).toBe('non_compliant');
    });

    test('should return warning for minor violations', () => {
      const violations = [{ severity: 'low' }];
      const invariants = [];
      const riskScore = { value: 5, classification: 'low' };
      
      const status = riskScoringService.calculateComplianceStatus(violations, invariants, riskScore);
      expect(status).toBe('warning');
    });
  });

  describe('Score Normalization', () => {
    test('should not exceed 100', () => {
      const violations = Array(100).fill({ severity: 'critical' });
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeLessThanOrEqual(100);
    });

    test('should not be negative', () => {
      const violations = [];
      const invariants = [];
      const result = riskScoringService.calculateRiskScore(violations, invariants);
      
      expect(result.value).toBeGreaterThanOrEqual(0);
    });
  });
});
