import { useState, useEffect } from 'react';
import { BarChart, TrendingUp } from 'lucide-react';
import { analyticsAPI } from '../services/api';
import { LineChart, Line, BarChart as RechartsBar, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Analytics() {
  const [agentPerformance, setAgentPerformance] = useState([]);
  const [violationTrends, setViolationTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [agentRes, trendsRes] = await Promise.all([
        analyticsAPI.getAgentPerformance(),
        analyticsAPI.getViolationTrends(7),
      ]);
      setAgentPerformance(agentRes.data.data);
      setViolationTrends(processTrendsData(trendsRes.data.data));
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const processTrendsData = (data) => {
    const grouped = {};
    data.forEach(item => {
      const date = item._id.date;
      if (!grouped[date]) {
        grouped[date] = { date, total: 0 };
      }
      grouped[date].total += item.count;
      grouped[date][item._id.category] = item.count;
    });
    return Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date));
  };

  if (loading) {
    return <div className="text-center py-12">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-600 mt-2">Advanced insights and performance metrics</p>
      </div>

      {/* Violation Trends */}
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Violation Trends (Last 7 Days)</h2>
        </div>
        {violationTrends.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={violationTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2} name="Total Violations" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-12 text-gray-500">No trend data available</div>
        )}
      </div>

      {/* Agent Performance */}
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <BarChart className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Agent Performance</h2>
        </div>
        
        {agentPerformance.length > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsBar data={agentPerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="agentId" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="avgRiskScore" fill="#ef4444" name="Avg Risk Score" />
                <Bar dataKey="complianceRate" fill="#22c55e" name="Compliance Rate %" />
              </RechartsBar>
            </ResponsiveContainer>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Agent ID</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">Conversations</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">Avg Risk</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">Violations</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">Critical</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">Compliance</th>
                  </tr>
                </thead>
                <tbody>
                  {agentPerformance.map((agent) => (
                    <tr key={agent.agentId} className="border-b border-gray-100">
                      <td className="py-3 px-4 font-medium text-gray-900">{agent.agentId}</td>
                      <td className="py-3 px-4 text-right text-gray-600">{agent.totalConversations}</td>
                      <td className="py-3 px-4 text-right">
                        <span className={`font-semibold ${getRiskColor(agent.avgRiskScore)}`}>
                          {agent.avgRiskScore}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600">{agent.totalViolations}</td>
                      <td className="py-3 px-4 text-right">
                        <span className="font-semibold text-danger-600">{agent.criticalViolations}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`font-semibold ${getComplianceColor(agent.complianceRate)}`}>
                          {agent.complianceRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-gray-500">No agent performance data available</div>
        )}
      </div>
    </div>
  );
}

function getRiskColor(score) {
  if (score < 20) return 'text-success-600';
  if (score < 40) return 'text-yellow-600';
  if (score < 70) return 'text-orange-600';
  return 'text-danger-600';
}

function getComplianceColor(rate) {
  if (rate >= 90) return 'text-success-600';
  if (rate >= 70) return 'text-yellow-600';
  return 'text-danger-600';
}
