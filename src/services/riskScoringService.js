
import { logger } from '../utils/logger.js';

/**
 * Risk Scoring Engine
 * Calculates transparent, explainable risk scores
 * based on violations and invariant verification results.
 */

const SEVERITY_WEIGHTS = {
  low: 10,
  medium: 30,
  high: 60,
  critical: 100,
};

const RISK_CLASSIFICATIONS = {
  low: { min: 0, max: 19 },
  moderate: { min: 20, max: 39 },
  high: { min: 40, max: 69 },
  critical: { min: 70, max: 100 },
};

class RiskScoringService {
  normalizeSeverity(severity) {
    const normalized = String(severity || 'low').toLowerCase().trim();

    return Object.hasOwn(SEVERITY_WEIGHTS, normalized)
      ? normalized
      : 'low';
  }

  calculateRiskScore(violations = [], invariantResults = []) {
    try {
      if (!Array.isArray(violations)) {
        violations = [];
      }

      if (!Array.isArray(invariantResults)) {
        invariantResults = [];
      }

      const severityCounts = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      };

      // Count violations by severity.
      violations.forEach((violation) => {
        const severity = this.normalizeSeverity(violation.severity);
        severityCounts[severity]++;
      });

      // Calculate violation score.
      let baseScore = 0;

      Object.entries(severityCounts).forEach(([severity, count]) => {
        baseScore += count * SEVERITY_WEIGHTS[severity];
      });

      // Add penalty for failed invariants.
      const failedInvariants = invariantResults.filter(
        (inv) => String(inv.status || '').toLowerCase() === 'fail'
      );

      failedInvariants.forEach((inv) => {
        const severity = this.normalizeSeverity(inv.severity);
        baseScore += SEVERITY_WEIGHTS[severity] * 0.5;
      });

      // Normalize score to 0-100.
      let normalizedScore = Math.min(100, baseScore / 2);

      // Critical violations must result in at least high risk.
      if (severityCounts.critical > 0) {
        normalizedScore = Math.max(normalizedScore, 40);
      }

      const finalScore = Math.round(normalizedScore * 100) / 100;

      const classification = this.classifyRisk(finalScore);

      logger.info(
        `Risk score calculated: ${finalScore} (${classification})`
      );

      return {
        value: finalScore,
        classification,
        breakdown: {
          lowSeverity: severityCounts.low,
          mediumSeverity: severityCounts.medium,
          highSeverity: severityCounts.high,
          criticalSeverity: severityCounts.critical,
        },
        methodology: {
          severityWeights: { ...SEVERITY_WEIGHTS },
          totalViolations: violations.length,
          failedInvariants: failedInvariants.length,
          normalization: 'baseScore / 2, capped at 100',
        },
      };

    } catch (error) {
      logger.error('Risk scoring error:', error);
      throw error;
    }
  }

  /**
   * Classify risk level.
   * Threshold comparisons also handle decimal scores correctly.
   */
  classifyRisk(score) {
    const value = Number(score);

    if (!Number.isFinite(value) || value < 0 || value > 100) {
      return 'critical';
    }

    if (value < 20) return 'low';
    if (value < 40) return 'moderate';
    if (value < 70) return 'high';

    return 'critical';
  }

  /**
   * Calculate overall compliance status.
   */
  calculateComplianceStatus(
    violations = [],
    invariantResults = [],
    riskScore = { classification: 'low' }
  ) {
    const hasCriticalViolations = violations.some(
      (v) => this.normalizeSeverity(v.severity) === 'critical'
    );

    if (hasCriticalViolations) {
      return 'non_compliant';
    }

    const hasFailedCriticalInvariants = invariantResults.some(
      (inv) =>
        String(inv.status || '').toLowerCase() === 'fail' &&
        this.normalizeSeverity(inv.severity) === 'critical'
    );

    if (hasFailedCriticalInvariants) {
      return 'non_compliant';
    }

    if (
      ['high', 'critical'].includes(
        String(riskScore.classification || '').toLowerCase()
      )
    ) {
      return 'non_compliant';
    }

    const hasIssues =
      violations.length > 0 ||
      invariantResults.some(
        (inv) => String(inv.status || '').toLowerCase() === 'fail'
      );

    if (hasIssues) {
      return 'warning';
    }

    return 'compliant';
  }

  /**
   * Generate comprehensive risk summary.
   */
  generateRiskSummary(
    violations = [],
    invariantResults = [],
    riskScore = { value: 0, classification: 'low' }
  ) {
    const summary = {
      totalViolations: violations.length,

      criticalViolations: violations.filter(
        (v) => this.normalizeSeverity(v.severity) === 'critical'
      ).length,

      highViolations: violations.filter(
        (v) => this.normalizeSeverity(v.severity) === 'high'
      ).length,

      mediumViolations: violations.filter(
        (v) => this.normalizeSeverity(v.severity) === 'medium'
      ).length,

      lowViolations: violations.filter(
        (v) => this.normalizeSeverity(v.severity) === 'low'
      ).length,

      invariantsPassed: invariantResults.filter(
        (inv) => String(inv.status || '').toLowerCase() === 'pass'
      ).length,

      invariantsFailed: invariantResults.filter(
        (inv) => String(inv.status || '').toLowerCase() === 'fail'
      ).length,

      riskScore: riskScore.value,
      riskClassification: riskScore.classification,

      topViolationCategories: this._getTopCategories(violations),
    };

    return summary;
  }

  /**
   * Get most frequent violation categories.
   */
  _getTopCategories(violations, limit = 3) {
    const categoryCounts = {};

    violations.forEach((violation) => {
      const category = violation.category || 'uncategorized';

      categoryCounts[category] =
        (categoryCounts[category] || 0) + 1;
    });

    return Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([category, count]) => ({
        category,
        count,
      }));
  }

  getSeverityWeights() {
    return { ...SEVERITY_WEIGHTS };
  }

  getRiskClassifications() {
    return { ...RISK_CLASSIFICATIONS };
  }
}

export const riskScoringService = new RiskScoringService();
