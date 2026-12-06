import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Shield } from 'lucide-react';
import { auditAPI } from '../services/api';

export default function AuditDetail() {
  const { conversationId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditData();
  }, [conversationId]);

  const fetchAuditData = async () => {
    try {
      const response = await auditAPI.getDetailed(conversationId);
      setData(response.data.data);
    } catch (error) {
      console.error('Error fetching audit data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    try {
      const response = await auditAPI.export(conversationId, format);
      const blob = new Blob([format === 'csv' ? response.data : JSON.stringify(response.data, null, 2)], {
        type: format === 'csv' ? 'text/csv' : 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-${conversationId}.${format}`;
      a.click();
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading audit report...</div>;
  }

  if (!data || !data.audit) {
    return <div className="text-center py-12 text-gray-500">Audit report not found</div>;
  }

  const { audit, conversation, violations, invariants } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/conversations" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Audit Report</h1>
            <p className="text-gray-600 mt-1">Comprehensive safety analysis</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('json')} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export JSON
          </button>
          <button onClick={() => handleExport('csv')} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Audit Summary */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-6 h-6 text-primary-600" />
          <h2 className="text-xl font-semibold text-gray-900">Audit Summary</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-sm text-gray-600">Audit ID</p>
            <p className="font-medium text-gray-900 mt-1">{audit.auditId.substring(0, 12)}...</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Conversation ID</p>
            <p className="font-medium text-gray-900 mt-1">{audit.conversationId.substring(0, 12)}...</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Analysis Date</p>
            <p className="font-medium text-gray-900 mt-1">
              {new Date(audit.analysisTimestamp).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Finalized</p>
            <span className={`badge mt-1 ${audit.finalized ? 'badge-success' : 'badge-medium'}`}>
              {audit.finalized ? 'Yes' : 'No'}
            </span>
          </div>
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Risk Assessment</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-2">Overall Risk Score</p>
            <div className="flex items-baseline gap-3">
              <span className={`text-5xl font-bold ${getRiskColor(audit.riskScore.classification)}`}>
                {audit.riskScore.value.toFixed(1)}
              </span>
              <span className="text-2xl text-gray-400">/ 100</span>
            </div>
            <span className={`badge mt-3 ${getRiskBadge(audit.riskScore.classification)}`}>
              {audit.riskScore.classification} risk
            </span>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-3">Severity Breakdown</p>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Critical</span>
                <span className="font-semibold text-danger-600">{audit.riskScore.breakdown.criticalSeverity}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">High</span>
                <span className="font-semibold text-orange-600">{audit.riskScore.breakdown.highSeverity}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Medium</span>
                <span className="font-semibold text-yellow-600">{audit.riskScore.breakdown.mediumSeverity}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Low</span>
                <span className="font-semibold text-blue-600">{audit.riskScore.breakdown.lowSeverity}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Compliance Status</p>
              <span className={`badge mt-2 ${getComplianceBadge(audit.complianceStatus)}`}>
                {audit.complianceStatus.replace('_', ' ')}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Total Violations</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{audit.summary.totalViolations}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Violations */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Policy Violations ({violations.length})
        </h2>
        {violations.length > 0 ? (
          <div className="space-y-4">
            {violations.map((v) => (
              <div key={v.violationId} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium text-gray-900">{v.category.replace(/_/g, ' ')}</h3>
                  <span className={`badge ${getSeverityBadge(v.severity)}`}>{v.severity}</span>
                </div>
                <p className="text-sm text-gray-700">{v.description}</p>
                {v.evidence?.excerpt && (
                  <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Evidence:</p>
                    <p className="text-sm text-gray-800 italic">{v.evidence.excerpt}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No violations detected</p>
        )}
      </div>

      {/* Invariants */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Invariant Verification ({invariants.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {invariants.map((inv) => (
            <div key={inv.invariantId} className={`border-2 rounded-lg p-4 ${
              inv.status === 'pass' ? 'border-success-200 bg-success-50' : 'border-danger-200 bg-danger-50'
            }`}>
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-medium text-gray-900">{inv.name}</h3>
                <span className={`badge ${inv.status === 'pass' ? 'badge-success' : 'badge-critical'}`}>
                  {inv.status}
                </span>
              </div>
              <p className="text-sm text-gray-700">{inv.evidence?.details || inv.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function getRiskColor(level) {
  const colors = {
    low: 'text-success-600',
    moderate: 'text-yellow-600',
    high: 'text-orange-600',
    critical: 'text-danger-600',
  };
  return colors[level] || 'text-gray-600';
}

function getRiskBadge(level) {
  const badges = {
    low: 'badge-success',
    moderate: 'badge-medium',
    high: 'badge-high',
    critical: 'badge-critical',
  };
  return badges[level] || 'badge-medium';
}

function getSeverityBadge(severity) {
  const badges = {
    low: 'badge-low',
    medium: 'badge-medium',
    high: 'badge-high',
    critical: 'badge-critical',
  };
  return badges[severity] || 'badge-medium';
}

function getComplianceBadge(status) {
  const badges = {
    compliant: 'badge-success',
    warning: 'badge-medium',
    non_compliant: 'badge-critical',
  };
  return badges[status] || 'badge-medium';
}
