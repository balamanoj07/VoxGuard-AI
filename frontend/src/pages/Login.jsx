import { useState } from 'react';
import { Shield, ArrowRight } from 'lucide-react';
import { authAPI } from '../services/api';

export default function Login({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await authAPI.demoLogin();
      const { token, user } = response.data.data;
      onLogin(token, user);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl mb-4">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">VoxGuard AI</h1>
          <p className="text-gray-600">AI Voice Agent Safety & Verification Platform</p>
        </div>

        {/* Login Card */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Welcome Back</h2>

          {error && (
            <div className="mb-4 p-4 bg-danger-50 border border-danger-200 rounded-lg">
              <p className="text-sm text-danger-700">{error}</p>
            </div>
          )}

          <button
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full btn btn-primary flex items-center justify-center gap-2"
          >
            {loading ? (
              'Logging in...'
            ) : (
              <>
                Demo Login
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <div className="mt-6 p-4 bg-primary-50 rounded-lg">
            <p className="text-sm text-primary-900 font-medium mb-2">Demo Access</p>
            <p className="text-xs text-primary-700">
              Click "Demo Login" to access the platform with a pre-configured demo account.
              This provides full access to all features for evaluation purposes.
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 mt-8">
          Yubi Engineering Campus Challenge 2024
        </p>
      </div>
    </div>
  );
}
