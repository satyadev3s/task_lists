import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LockKeyhole } from 'lucide-react';
import { authService } from '../../services/authService';
import AuthLayout from '../../components/auth/AuthLayout';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword({ token: token.trim(), password });
      setSuccess(true);
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout eyebrow="ACCOUNT SECURITY" title="A fresh start is one step away." description="Choose a new password and get back to making steady progress on your plans.">
      <section className="auth-form-card" aria-labelledby="reset-title">
          <div className="auth-form-heading">
            <span className="auth-form-icon"><LockKeyhole size={17} /></span>
            <span className="auth-form-kicker">ACCOUNT RECOVERY</span>
            <h1 id="reset-title">Set a new password</h1>
            <p>Choose something secure that you haven’t used before.</p>
          </div>
          {error && (
            <div className="auth-alert" role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="auth-success">
              <CheckCircle2 size={16} />
              <span>Password updated. Redirecting to sign in...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              {!initialToken && (
                <div>
                  <label
                    htmlFor="reset-token"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Reset token
                  </label>
                  <input
                    id="reset-token"
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste your reset token"
                    className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[13px] text-slate-950 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="new-pwd"
                  className="block text-[13px] font-medium text-slate-700"
                >
                  New password
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[13px] text-slate-950 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-pwd"
                  className="block text-[13px] font-medium text-slate-700"
                >
                  Confirm password
                </label>
                <input
                  id="confirm-pwd"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 h-9 w-full rounded-md border border-slate-200 px-3 text-[13px] text-slate-950 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex h-9 w-full items-center justify-center rounded-md bg-slate-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Reset password'}
              </button>
            </form>
          )}

          <p className="auth-switch">
            <Link
              to="/login"
              className="font-medium text-slate-900 underline-offset-2 hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </section>
    </AuthLayout>
  );
}
