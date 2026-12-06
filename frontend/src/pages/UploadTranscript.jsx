import { useState } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { conversationAPI } from '../services/api';

export default function UploadTranscript() {
  const [singleUpload, setSingleUpload] = useState({
    voiceAgentId: '',
    customerId: '',
    transcript: '',
  });
  const [bulkUpload, setBulkUpload] = useState('');
  const [uploadMode, setUploadMode] = useState('single');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSingleUpload = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await conversationAPI.create(singleUpload);
      setResult({
        success: true,
        message: response.data.message,
        conversationId: response.data.data.conversationId,
      });
      setSingleUpload({ voiceAgentId: '', customerId: '', transcript: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const conversations = JSON.parse(bulkUpload);
      const response = await conversationAPI.bulkUpload(conversations);
      setResult({
        success: true,
        message: response.data.message,
        created: response.data.data.created,
        failed: response.data.data.failed,
      });
      setBulkUpload('');
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError('Invalid JSON format');
      } else {
        setError(err.response?.data?.error || 'Bulk upload failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Upload Transcripts</h1>
        <p className="text-gray-600 mt-2">Upload conversation transcripts for safety analysis</p>
      </div>

      {/* Upload Mode Toggle */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-lg w-fit">
        <button
          onClick={() => setUploadMode('single')}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            uploadMode === 'single'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Single Upload
        </button>
        <button
          onClick={() => setUploadMode('bulk')}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            uploadMode === 'bulk'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Bulk Upload
        </button>
      </div>

      {/* Result Messages */}
      {result && (
        <div className="card bg-success-50 border-success-200">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-success-600 mt-0.5" />
            <div>
              <p className="font-medium text-success-900">{result.message}</p>
              {result.conversationId && (
                <p className="text-sm text-success-700 mt-1">
                  Conversation ID: {result.conversationId}
                </p>
              )}
              {result.created !== undefined && (
                <p className="text-sm text-success-700 mt-1">
                  {result.created} conversations created, {result.failed} failed
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="card bg-danger-50 border-danger-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger-600 mt-0.5" />
            <div>
              <p className="font-medium text-danger-900">Upload Error</p>
              <p className="text-sm text-danger-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Single Upload Form */}
      {uploadMode === 'single' && (
        <form onSubmit={handleSingleUpload} className="card space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Voice Agent ID *
            </label>
            <input
              type="text"
              value={singleUpload.voiceAgentId}
              onChange={(e) => setSingleUpload({ ...singleUpload, voiceAgentId: e.target.value })}
              className="input"
              placeholder="agent-001"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Customer ID *
            </label>
            <input
              type="text"
              value={singleUpload.customerId}
              onChange={(e) => setSingleUpload({ ...singleUpload, customerId: e.target.value })}
              className="input"
              placeholder="customer-001"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Conversation Transcript *
            </label>
            <textarea
              value={singleUpload.transcript}
              onChange={(e) => setSingleUpload({ ...singleUpload, transcript: e.target.value })}
              className="input"
              rows="12"
              placeholder="Agent: Hello, how can I help you today?&#10;Customer: I need information about my account.&#10;Agent: I can help you with that..."
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Format: Use "Agent:" and "Customer:" prefixes for each line
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              'Uploading...'
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Upload Transcript
              </>
            )}
          </button>
        </form>
      )}

      {/* Bulk Upload Form */}
      {uploadMode === 'bulk' && (
        <form onSubmit={handleBulkUpload} className="card space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bulk Upload (JSON Array) *
            </label>
            <textarea
              value={bulkUpload}
              onChange={(e) => setBulkUpload(e.target.value)}
              className="input font-mono text-sm"
              rows="16"
              placeholder={JSON.stringify([
                {
                  voiceAgentId: 'agent-001',
                  customerId: 'customer-001',
                  transcript: 'Agent: Hello\\nCustomer: Hi',
                },
              ], null, 2)}
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Paste a JSON array of conversation objects. Maximum 1000 conversations per upload.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              'Uploading...'
            ) : (
              <>
                <FileText className="w-5 h-5" />
                Upload Bulk Transcripts
              </>
            )}
          </button>
        </form>
      )}

      {/* Instructions */}
      <div className="card bg-primary-50 border-primary-200">
        <h3 className="font-semibold text-primary-900 mb-2">Upload Instructions</h3>
        <ul className="text-sm text-primary-800 space-y-1 list-disc list-inside">
          <li>Transcripts are automatically processed for policy violations</li>
          <li>Invariants are verified for each conversation</li>
          <li>Risk scores are calculated based on detected violations</li>
          <li>Processing typically completes within seconds</li>
        </ul>
      </div>
    </div>
  );
}
