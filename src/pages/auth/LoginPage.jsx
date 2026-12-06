import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import AuthLayout from '../../components/auth/AuthLayout';
import Modal from '../../components/common/Modal';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetLink, setResetLink] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await login({ email, password, rememberMe });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const openForgotPassword = () => {
    setResetEmail(email);
    setResetSent(false);
    setResetLink('');
    setForgotError('');
    setForgotOpen(true);
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    try {
      const result = await authService.forgotPassword(resetEmail.trim());
      const token = result?.resetToken;
      if (token) setResetLink(`${window.location.origin}/reset-password?token=${encodeURIComponent(token)}`);
      setResetSent(true);
    } catch (err) {
      setForgotError(err.message || 'We could not send reset instructions. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <>
      <AuthLayout
        eyebrow="WELCOME BACK"
        title="Make space for what matters."
        description="Bring your daily tasks and long-range plans into one clear place, then move forward at your own pace."
      >
        <section className="auth-form-card" aria-labelledby="login-title">
          <div className="auth-form-heading">
            <span className="auth-form-icon"><LockKeyhole size={17} /></span>
            <span className="auth-form-kicker">YOUR WORKSPACE AWAITS</span>
            <h1 id="login-title">Sign in to TaskFlow</h1>
            <p>Pick up right where you left off.</p>
          </div>

          {submitError && (
            <div className="auth-alert" role="alert"><AlertCircle size={16} /><span>{submitError}</span></div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="login-email">Email address</label>
              <div className="auth-input-wrap"><Mail size={16} aria-hidden="true" />
                <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />
              </div>
              {errors.email && <p className="auth-field-error">{errors.email}</p>}
            </div>

            <div className="auth-field">
              <div className="auth-label-row"><label htmlFor="login-password">Password</label>
                <button type="button" onClick={openForgotPassword} className="auth-link-button">Forgot password?</button>
              </div>
              <div className="auth-input-wrap"><LockKeyhole size={16} aria-hidden="true" />
                <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" aria-invalid={Boolean(errors.password)} />
                <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="auth-field-error">{errors.password}</p>}
            </div>

            <label className="auth-remember"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /><span>Keep me signed in</span></label>

            <button type="submit" disabled={loading} className="auth-submit">
              {loading ? 'Signing in…' : <>Continue to your plans <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="auth-switch">New to TaskFlow? <Link to="/register">Create an account <ArrowUpRight size={13} /></Link></div>
        </section>
      </AuthLayout>

      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset your password" description="We’ll send a secure reset link if an account matches that email." size="sm">
        {resetSent ? (
          <div className="auth-reset-confirmation">
            <span className="auth-reset-check"><Mail size={18} /></span>
            <p>If an account exists for <strong>{resetEmail}</strong>, reset instructions are on their way.</p>
            {resetLink && <Link to={resetLink.replace(window.location.origin, '')} onClick={() => setForgotOpen(false)} className="auth-dev-reset-link">Open the reset page <ArrowUpRight size={14} /></Link>}
            <button type="button" onClick={() => setForgotOpen(false)} className="auth-submit">Done</button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="auth-form auth-forgot-form">
            {forgotError && <div className="auth-alert" role="alert"><AlertCircle size={16} /><span>{forgotError}</span></div>}
            <div className="auth-field"><label htmlFor="reset-email">Email address</label>
              <div className="auth-input-wrap"><Mail size={16} aria-hidden="true" /><input id="reset-email" type="email" autoComplete="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="you@example.com" /></div>
            </div>
            <button type="submit" disabled={forgotLoading} className="auth-submit">{forgotLoading ? 'Sending…' : <>Send reset link <ArrowRight size={16} /></>}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
