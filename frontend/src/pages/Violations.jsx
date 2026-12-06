import { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { analyticsAPI } from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

export default function Violations() {
  const [distribution, setDistribution] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await analyticsAPI.getViolationDistribution();
      setDistribution(response.data.data);
    } catch (error) {
      console.error('Error fetching violation data:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Violation Monitoring</h1>
        <p className="text-gray-600 mt-2">Track policy violations across all conversations</p>
      </div>

      {/* Distribution Chart */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Violation Category Distribution</h2>
        {loading ? (
          <div className="text-center py-12 text-gray-600">Loading...</div>
        ) : distribution.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={distribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ category, count }) => `${category.replace(/_/g, ' ')}: ${count}`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="count"
                nameKey="category"
              >
                {distribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name.replace(/_/g, ' ')]} />
              <Legend formatter={(value) => value.replace(/_/g, ' ')} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-12 text-gray-500">No violations detected yet</div>
        )}
      </div>

      {/* Category Details */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Violation Categories</h2>
        <div className="space-y-3">
          {distribution.map((item, index) => (
            <div key={item.category} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <div>
                  <p className="font-medium text-gray-900 capitalize">{item.category.replace(/_/g, ' ')}</p>
                  <p className="text-sm text-gray-600">Policy violation type</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-gray-900">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
