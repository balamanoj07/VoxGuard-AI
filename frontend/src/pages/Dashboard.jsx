import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  MessageSquare, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  Shield,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { analyticsAPI, auditAPI } from '../services/api';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [recentAudits, setRecentAudits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, auditsRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        analyticsAPI.getRecentAudits(10),
      ]);
      setAnalytics(analyticsRes.data.data);
      setRecentAudits(auditsRes.data.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  const stats = [
    {
      name: 'Total Conversations',
      value: analytics?.summary?.totalConversations || 0,
      icon: MessageSquare,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      name: 'Total Violations',
      value: analytics?.summary?.totalViolations || 0,
      icon: AlertTriangle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      name: 'Critical Violations',
      value: analytics?.summary?.criticalViolations || 0,
      icon: Shield,
      color: 'text-danger-600',
      bgColor: 'bg-danger-100',
    },
    {
      name: 'Compliance Rate',
      value: `${analytics?.summary?.compliancePercentage || 0}%`,
      icon: CheckCircle,
      color: 'text-success-600',
      bgColor: 'bg-success-100',
    },
  ];

  const riskDistribution = analytics?.riskDistribution?.map(r => ({
    name: r.level?.charAt(0).toUpperCase() + r.level?.slice(1) || 'Unknown',
    value: r.count,
    level: r.level,
  })) || [];

  // Risk level colors: Low=Green, Moderate=Yellow, High=Orange, Critical=Red
  const getRiskColor = (level) => {
    const colors = {
      low: '#22c55e',       // Green
      moderate: '#eab308',  // Yellow
      high: '#f97316',      // Orange
      critical: '#ef4444',  // Red
    };
    return colors[level?.toLowerCase()] || '#94a3b8';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">AI Voice Agent Safety Monitoring</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.name}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Level Distribution</h3>
          {riskDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getRiskColor(entry.level)} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </div>

        {/* Compliance Status */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance Status</h3>
          {analytics?.complianceDistribution?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.complianceDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="status" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </div>
      </div>

      {/* Recent Audits */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Recent Audits</h3>
          <Link to="/conversations" className="text-primary-600 hover:text-primary-700 flex items-center gap-1 text-sm font-medium">
            View All
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentAudits.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Conversation ID</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Agent ID</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Risk Score</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Violations</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentAudits.map((audit) => (
                  <tr key={audit.auditId} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <Link to={`/audit/${audit.conversationId}`} className="text-primary-600 hover:text-primary-700 font-medium">
                        {audit.conversationId.substring(0, 8)}...
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{audit.voiceAgentId}</td>
                    <td className="py-3 px-4">
                      <span className={`badge ${getRiskBadgeClass(audit.riskScore.classification)}`}>
                        {audit.riskScore.value.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {audit.summary.criticalViolations > 0 && (
                        <span className="text-danger-600 font-medium">{audit.summary.criticalViolations} critical</span>
                      )} {audit.summary.totalViolations} total
                    </td>
                    <td className="py-3 px-4">
                      <span className={`badge ${getComplianceBadgeClass(audit.complianceStatus)}`}>
                        {audit.complianceStatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(audit.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            No audits yet. Upload conversations to get started.
          </div>
        )}
      </div>
    </div>
  );
}

function getRiskBadgeClass(level) {
  const classes = {
    low: 'badge-low',
    moderate: 'badge-medium',
    high: 'badge-high',
    critical: 'badge-critical',
  };
  return classes[level] || 'badge-low';
}

function getComplianceBadgeClass(status) {
  const classes = {
    compliant: 'badge-success',
    warning: 'badge-medium',
    non_compliant: 'badge-critical',
  };
  return classes[status] || 'badge-medium';
}
