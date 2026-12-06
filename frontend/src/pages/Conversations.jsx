
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { conversationAPI } from '../services/api';

export default function Conversations() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  const [filters, setFilters] = useState({
    status: '',
    voiceAgentId: '',
  });

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filters.status) {
        params.status = filters.status;
      }

      if (filters.voiceAgentId) {
        params.voiceAgentId = filters.voiceAgentId;
      }

      const response = await conversationAPI.getAll(params);

      const result = response?.data?.data;

      if (!result || !Array.isArray(result.conversations)) {
        throw new Error('Invalid response received from server');
      }

      setConversations(result.conversations);

      setPagination((previous) => ({
        ...previous,
        ...(result.pagination || {}),
      }));

    } catch (err) {
      console.error(
        'Error fetching conversations:',
        err.response?.data || err
      );

      setConversations([]);

      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to load conversations.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.limit,
    filters.status,
    filters.voiceAgentId,
  ]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const handleStatusFilter = (e) => {
    setFilters((previous) => ({
      ...previous,
      status: e.target.value,
    }));

    setPagination((previous) => ({
      ...previous,
      page: 1,
    }));
  };

  const handleRefresh = () => {
    fetchConversations();
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-medium',
      processing: 'badge-low',
      completed: 'badge-success',
      failed: 'badge-critical',
    };

    return badges[status] || 'badge-medium';
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Conversations
          </h1>

          <p className="text-gray-600 mt-2">
            View and manage voice agent conversations
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading}
          className="btn btn-secondary flex items-center gap-2"
        >
          <RefreshCw
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>

            <select
              value={filters.status}
              onChange={handleStatusFilter}
              className="input"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

        </div>
      </div>

      {/* Conversations Table */}
      <div className="card">

        {loading ? (
          <div className="text-center py-12 text-gray-600">
            Loading conversations...
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 font-medium mb-3">
              {error}
            </p>

            <button
              onClick={handleRefresh}
              className="btn btn-secondary"
            >
              Try Again
            </button>
          </div>
        ) : conversations.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">

                <thead>
                  <tr className="border-b border-gray-200">

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Conversation ID
                    </th>

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Agent ID
                    </th>

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Customer ID
                    </th>

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Status
                    </th>

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Created At
                    </th>

                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Actions
                    </th>

                  </tr>
                </thead>

                <tbody>
                  {conversations.map((conv) => (
                    <tr
                      key={conv.conversationId}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >

                      <td className="py-3 px-4">
                        <Link
                          to={`/conversations/${conv.conversationId}`}
                          className="text-primary-600 hover:text-primary-700 font-medium"
                        >
                          {conv.conversationId?.substring(0, 12)}...
                        </Link>
                      </td>

                      <td className="py-3 px-4 text-sm text-gray-600">
                        {conv.voiceAgentId}
                      </td>

                      <td className="py-3 px-4 text-sm text-gray-600">
                        {conv.customerId}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`badge ${getStatusBadge(conv.status)}`}
                        >
                          {conv.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-sm text-gray-600">
                        {conv.createdAt
                          ? new Date(conv.createdAt).toLocaleString()
                          : 'N/A'}
                      </td>

                      <td className="py-3 px-4">
                        <Link
                          to={`/conversations/${conv.conversationId}`}
                          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                        >
                          View Details
                        </Link>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            {/* Pagination */}
            <div className="mt-6 flex items-center justify-between">

              <div className="text-sm text-gray-600">
                Showing {conversations.length} of {pagination.total} conversations
              </div>

              <div className="flex items-center gap-2">

                <button
                  onClick={() =>
                    setPagination((previous) => ({
                      ...previous,
                      page: previous.page - 1,
                    }))
                  }
                  disabled={pagination.page <= 1}
                  className="btn btn-secondary"
                >
                  Previous
                </button>

                <span className="px-3 py-2 text-sm text-gray-700">
                  Page {pagination.page} of {Math.max(pagination.pages, 1)}
                </span>

                <button
                  onClick={() =>
                    setPagination((previous) => ({
                      ...previous,
                      page: previous.page + 1,
                    }))
                  }
                  disabled={
                    pagination.page >= pagination.pages ||
                    pagination.pages === 0
                  }
                  className="btn btn-secondary"
                >
                  Next
                </button>

              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-gray-500">
            No conversations found. Upload transcripts to get started.
          </div>
        )}

      </div>
    </div>
  );
}
