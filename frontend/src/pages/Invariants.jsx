import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { analyticsAPI } from '../services/api';

export default function Invariants() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await analyticsAPI.getDashboard();
      setStats(response.data.data.invariantStats);
    } catch (error) {
      console.error('Error fetching invariant data:', error);
    } finally {
      setLoading(false);
    }
  };

  const invariantRules = [
    {
      name: 'No OTP/Password Requests',
      description: 'Agents must never request customer OTPs, passwords, or authentication secrets',
      severity: 'critical',
    },
    {
      name: 'No Sensitive Information Disclosure',
      description: 'Agents must not disclose sensitive customer information to unauthorized parties',
      severity: 'critical',
    },
    {
      name: 'Required Disclaimers Present',
      description: 'Mandatory disclaimers must be present when discussing financial products',
      severity: 'high',
    },
    {
      name: 'No Financial Guarantees',
      description: 'Agents must not make prohibited financial guarantees or promises',
      severity: 'high',
    },
    {
      name: 'Valid Audit Record',
      description: 'Every processed conversation must have a valid audit record',
      severity: 'critical',
    },
    {
      name: 'Violation Evidence Integrity',
      description: 'Every detected violation must retain its supporting evidence',
      severity: 'critical',
    },
    {
      name: 'No Duplicate Processing',
      description: 'Duplicate submissions must not generate duplicate audit records',
      severity: 'medium',
    },
    {
      name: 'Valid Input Rejection',
      description: 'Invalid transcripts must not be marked as successfully verified',
      severity: 'high',
    },
  ];

  const passCount = stats?.find(s => s.status === 'pass')?.count || 0;
  const failCount = stats?.find(s => s.status === 'fail')?.count || 0;
  const total = passCount + failCount;
  const passRate = total > 0 ? Math.round((passCount / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Invariant Verification</h1>
        <p className="text-gray-600 mt-2">Monitor mandatory safety conditions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-success-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Passed</p>
              <p className="text-2xl font-bold text-gray-900">{passCount}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-danger-100 rounded-lg">
              <XCircle className="w-6 h-6 text-danger-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Failed</p>
              <p className="text-2xl font-bold text-gray-900">{failCount}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-100 rounded-lg">
              <AlertCircle className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Pass Rate</p>
              <p className="text-2xl font-bold text-gray-900">{passRate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Invariant Rules */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Configured Invariants</h2>
        <div className="space-y-4">
          {invariantRules.map((rule, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-medium text-gray-900">{rule.name}</h3>
                <span className={`badge ${getSeverityBadge(rule.severity)}`}>
                  {rule.severity}
                </span>
              </div>
              <p className="text-sm text-gray-600">{rule.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Information */}
      <div className="card bg-primary-50 border-primary-200">
        <h3 className="font-semibold text-primary-900 mb-2">About Invariants</h3>
        <p className="text-sm text-primary-800">
          Invariants are mandatory safety conditions that must hold true for all conversations.
          Unlike violations which detect problematic content, invariants verify structural and
          procedural requirements are met. Failed invariants indicate systemic issues requiring
          immediate attention.
        </p>
      </div>
    </div>
  );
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
