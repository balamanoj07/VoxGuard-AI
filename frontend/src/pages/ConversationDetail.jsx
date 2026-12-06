import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, CheckCircle, FileText } from 'lucide-react';
import { conversationAPI, auditAPI } from '../services/api';

export default function ConversationDetail() {
  const { conversationId } = useParams();
  const [conversation, setConversation] = useState(null);
  const [violations, setViolations] = useState([]);
  const [invariants, setInvariants] = useState([]);
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDetails();
  }, [conversationId]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const [convRes, violRes, invRes, auditRes] = await Promise.all([
        conversationAPI.getById(conversationId),
        conversationAPI.getViolations(conversationId),
        conversationAPI.getInvariants(conversationId),
        auditAPI.getByConversation(conversationId).catch(() => ({ data: { data: null } })),
      ]);
      setConversation(convRes.data.data);
      setViolations(violRes.data.data);
      setInvariants(invRes.data.data);
      setAudit(auditRes.data.data);
    } catch (error) {
      console.error('Error fetching conversation details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading conversation details...</div>;
  }

  if (!conversation) {
    return <div className="text-center py-12 text-gray-500">Conversation not found</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/conversations" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Conversation Details</h1>
          <p className="text-gray-600 mt-1">{conversationId}</p>
        </div>
      </div>

      {/* Overview */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-sm text-gray-600">Agent ID</p>
            <p className="font-medium text-gray-900 mt-1">{conversation.voiceAgentId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Customer ID</p>
            <p className="font-medium text-gray-900 mt-1">{conversation.customerId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Status</p>
            <span className={`badge ${getStatusBadge(conversation.status)} mt-1`}>
              {conversation.status}
            </span>
          </div>
          <div>
            <p className="text-sm text-gray-600">Created</p>
            <p className="font-medium text-gray-900 mt-1">
              {new Date(conversation.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        {audit && (
          <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600">Risk Score</p>
              <span className={`text-2xl font-bold ${getRiskColor(audit.riskScore.classification)}`}>
                {audit.riskScore.value.toFixed(1)}
              </span>
              <span className="text-sm text-gray-600 ml-2">/ 100</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Compliance Status</p>
              <span className={`badge mt-2 ${getComplianceBadge(audit.complianceStatus)}`}>
                {audit.complianceStatus.replace('_', ' ')}
              </span>
            </div>
            <div>
              <Link to={`/audit/${conversationId}`} className="btn btn-primary mt-4">
                View Full Audit Report
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Violations */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-orange-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Violations ({violations.length})
          </h2>
        </div>

        {violations.length > 0 ? (
          <div className="space-y-4">
            {violations.map((violation) => (
              <div key={violation.violationId} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className={`badge ${getSeverityBadge(violation.severity)}`}>
                      {violation.severity}
                    </span>
                    <h3 className="font-medium text-gray-900 mt-2">{violation.category.replace(/_/g, ' ')}</h3>
                  </div>
                </div>
                <p className="text-sm text-gray-700 mt-2">{violation.description}</p>
                <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Evidence:</p>
                  <p className="text-sm text-gray-800 italic">{violation.evidence.excerpt}</p>
                  <p className="text-xs text-gray-500 mt-2">Speaker: {violation.evidence.speaker}</p>
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  <strong>Recommended Action:</strong> {violation.recommendedAction}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No violations detected</p>
        )}
      </div>

      {/* Invariants */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle className="w-5 h-5 text-success-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Invariant Checks ({invariants.length})
          </h2>
        </div>

        {invariants.length > 0 ? (
          <div className="space-y-3">
            {invariants.map((inv) => (
              <div key={inv.invariantId} className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg">
                <div className="mt-1">
                  {inv.status === 'pass' ? (
                    <CheckCircle className="w-5 h-5 text-success-600" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-danger-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium text-gray-900">{inv.name}</h3>
                    <span className={`badge ${inv.status === 'pass' ? 'badge-success' : 'badge-critical'}`}>
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{inv.description}</p>
                  <p className="text-sm text-gray-700 mt-2">{inv.evidence.details}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No invariant checks performed</p>
        )}
      </div>

      {/* Transcript */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Conversation Transcript</h2>
        </div>
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
          <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
            {conversation.transcript}
          </pre>
        </div>
      </div>
    </div>
  );
}

function getStatusBadge(status) {
  const badges = {
    pending: 'badge-medium',
    processing: 'badge-low',
    completed: 'badge-success',
    failed: 'badge-critical',
  };
  return badges[status] || 'badge-medium';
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

function getRiskColor(level) {
  const colors = {
    low: 'text-success-600',
    moderate: 'text-yellow-600',
    high: 'text-orange-600',
    critical: 'text-danger-600',
  };
  return colors[level] || 'text-gray-600';
}

function getComplianceBadge(status) {
  const badges = {
    compliant: 'badge-success',
    warning: 'badge-medium',
    non_compliant: 'badge-critical',
  };
  return badges[status] || 'badge-medium';
}
