import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  loginUserApi,
  registerUserApi,
  requestOtpApi,
  verifyOtpApi,
  forgotPasswordApi,
  resetPasswordApi,
  googleAuthApi,
  getAuthProvidersApi,
  setAuthToken
} from '../../services/api';
import {
  X,
  Lock,
  Mail,
  Phone,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const ROLE_CONFIG = {
  tenant: { emoji: '🏠', label: 'Tenant', desc: 'Find & book rooms', color: 'var(--teal)' },
  owner: { emoji: '🏢', label: 'Owner', desc: 'List your property', color: 'var(--amber-dark)' },
  broker: { emoji: '🤝', label: 'Broker', desc: 'Manage portfolio', color: '#7c3aed' }
};

const GoogleLogoSvg = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
  </svg>
);

const inputStyle = {
  width: '100%',
  padding: '11px 14px 11px 36px',
  borderRadius: 10,
  border: '1px solid var(--border-col)',
  fontSize: 13.5,
  background: 'var(--surface-2)',
  color: 'var(--text-primary)',
  outline: 'none'
};

const eyeButtonStyle = {
  position: 'absolute',
  right: 10,
  top: '50%',
  transform: 'translateY(-50%)',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--text-muted)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 4
};

export const AuthModal = () => {
  const { authModalOpen, setAuthModalOpen, setCurrentUser, setCurrentRole, showToast } = useApp();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [loginMethod, setLoginMethod] = useState('password'); // 'password' | 'otp'
  const [selectedRole, setSelectedRole] = useState('tenant');

  // Shared credentials fields
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // OTP & Password Reset steps
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resetRequested, setResetRequested] = useState(false);
  const [resetCode, setResetCode] = useState('');

  // Google OAuth state
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const googleBtnRef = useRef(null);

  // Status feedback
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [previewCode, setPreviewCode] = useState('');

  useEffect(() => {
    if (!authModalOpen) return;
    getAuthProvidersApi()
      .then((res) => {
        if (res?.data?.googleClientId && !googleClientId) {
          setGoogleClientId(res.data.googleClientId);
        }
      })
      .catch(() => {});
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen || !googleClientId || !googleBtnRef.current) return;

    const initGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setSubmitting(true);
          setErrorMsg('');
          try {
            const res = await googleAuthApi(response.credential, selectedRole);
            const { token, user } = res.data || {};
            if (token && user) {
              finishAuth(token, user, `Signed in with Google as ${user.name.split(' ')[0]}!`);
            }
          } catch (err) {
            setErrorMsg(err.message);
          } finally {
            setSubmitting(false);
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: '380',
        text: 'continue_with'
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.body.appendChild(script);
  }, [authModalOpen, googleClientId, mode, selectedRole]);

  if (!authModalOpen) return null;

  const clearFeedback = () => {
    setErrorMsg('');
    setInfoMsg('');
    setPreviewCode('');
  };

  const resetFormState = () => {
    clearFeedback();
    setPassword('');
    setNewPassword('');
    setOtpCode('');
    setResetCode('');
    setOtpRequested(false);
    setResetRequested(false);
    setShowPassword(false);
    setShowRegPassword(false);
    setShowNewPassword(false);
  };

  const handleClose = () => {
    setAuthModalOpen(false);
    setSubmitting(false);
    clearFeedback();
  };

  const finishAuth = (token, user, toastText) => {
    setAuthToken(token);
    setCurrentUser(user);
    setCurrentRole(user.role || 'tenant');
    setAuthModalOpen(false);
    resetFormState();
    showToast(toastText);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    clearFeedback();
    setOtpRequested(false);
    setResetRequested(false);
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your email or 10-digit phone number and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginUserApi(identifier.trim(), password);
      const { token, user } = res.data || {};
      if (token && user) {
        finishAuth(token, user, `Welcome back, ${user.name.split(' ')[0]}!`);
      }
    } catch (err) {
      setErrorMsg(err.message);
      showToast(`⚠️ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!identifier.trim()) {
      setErrorMsg('Enter your registered 10-digit mobile number or Gmail address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestOtpApi(identifier.trim());
      const d = res.data || {};
      setOtpRequested(true);
      setInfoMsg(
        d.gatewayConfigured
          ? `6-digit verification code sent via ${d.channel?.toUpperCase()} to ${d.maskedTarget}.`
          : `6-digit verification code generated for ${d.maskedTarget} (valid ${d.expiresInMinutes} mins).`
      );
      if (d.previewCode) setPreviewCode(d.previewCode);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await verifyOtpApi(identifier.trim(), otpCode.trim());
      const { token, user } = res.data || {};
      if (token && user) {
        finishAuth(token, user, `Verified & signed in as ${user.name.split(' ')[0]}!`);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!identifier.trim()) {
      setErrorMsg('Enter your registered email or mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await forgotPasswordApi(identifier.trim());
      const d = res.data || {};
      setResetRequested(true);
      setInfoMsg(`Reset code ready for ${d.maskedTarget} (expires in ${d.expiresInMinutes} mins).`);
      if (d.previewCode) setPreviewCode(d.previewCode);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (resetCode.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPasswordApi(identifier.trim(), resetCode.trim(), newPassword);
      const { token, user } = res.data || {};
      if (token && user) {
        finishAuth(token, user, 'Password updated and signed in securely!');
      } else {
        switchMode('login');
        setInfoMsg('Password reset successfully. You can now sign in.');
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!name.trim() || !email.trim() || phone.length < 10 || password.length < 6) {
      setErrorMsg('Please fill Full Name, valid Email, 10-digit Mobile, and a 6+ character password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerUserApi({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: selectedRole
      });
      const { token, user } = res.data || {};
      if (token && user) {
        finishAuth(token, user, `Account created! Signed in as ${user.role}.`);
      }
    } catch (err) {
      setErrorMsg(err.message);
      showToast(`⚠️ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGmailQuickClick = () => {
    clearFeedback();
    setMode('login');
    setLoginMethod('otp');
    setOtpRequested(false);
    if (!identifier.includes('@')) {
      setIdentifier('');
    }
    setInfoMsg('Enter your @gmail.com address below to sign in with an instant 6-digit verification code (or switch to Password login).');
  };

  return (
    <div className="rn-modal-overlay" onClick={handleClose}>
      <div className="rn-modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '26px 26px 22px' }}>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img src="/logo.png" alt="RoomNest" style={{ width: 40, height: 40, borderRadius: 10 }} />
              <div>
                <h3 style={{ fontFamily: 'var(--font-h)', fontSize: 19, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {mode === 'login' ? 'Sign In to RoomNest' : mode === 'register' ? 'Create RoomNest Account' : 'Reset Your Password'}
                </h3>
                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Verified Pan-India Accommodation Platform</p>
              </div>
            </div>
            <button type="button" className="rn-modal-close" onClick={handleClose} style={{ flexShrink: 0 }} aria-label="Close modal">
              <X size={16} />
            </button>
          </div>

          {/* Mode Tabs (hidden in Forgot flow with a Back link instead) */}
          {mode !== 'forgot' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16, padding: 4, background: 'var(--surface-2)', borderRadius: 12, border: '1px solid var(--border-col)' }}>
              <button
                type="button"
                onClick={() => switchMode('login')}
                style={{
                  padding: '9px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700,
                  background: mode === 'login' ? 'var(--teal)' : 'transparent',
                  color: mode === 'login' ? 'white' : 'var(--text-sec)'
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                style={{
                  padding: '9px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700,
                  background: mode === 'register' ? 'var(--teal)' : 'transparent',
                  color: mode === 'register' ? 'white' : 'var(--text-sec)'
                }}
              >
                Register
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14,
                background: 'transparent', border: 'none', color: 'var(--teal)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', padding: 0
              }}
            >
              <ArrowLeft size={14} /> Back to Sign In
            </button>
          )}

          {/* Inline Error / Info / Preview Code Banners */}
          {errorMsg && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px', marginBottom: 14, borderRadius: 10, background: 'rgba(220, 38, 38, 0.1)', border: '1px solid rgba(220, 38, 38, 0.3)', color: '#dc2626', fontSize: 12, fontWeight: 600 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', marginBottom: 14, borderRadius: 10, background: 'rgba(13, 148, 136, 0.1)', border: '1px solid rgba(13, 148, 136, 0.3)', color: 'var(--teal-dark)', fontSize: 12, fontWeight: 600 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{infoMsg}</span>
              </div>
              {previewCode && (
                <div style={{ marginTop: 4, padding: '6px 10px', borderRadius: 8, background: 'var(--surface)', border: '1px dashed var(--teal)', fontSize: 12, color: 'var(--text-primary)' }}>
                  Local Verification Code: <strong style={{ letterSpacing: 2 }}>{previewCode}</strong>
                </div>
              )}
            </div>
          )}

          {/* LOGIN MODE */}
          {mode === 'login' && (
            <div>
              {/* Password vs Phone/Gmail OTP Switcher */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                <button
                  type="button"
                  onClick={() => { setLoginMethod('password'); setOtpRequested(false); clearFeedback(); }}
                  style={{
                    flex: 1, padding: '7px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                    border: '1px solid',
                    borderColor: loginMethod === 'password' ? 'var(--teal)' : 'var(--border-col)',
                    background: loginMethod === 'password' ? 'rgba(13,148,136,0.1)' : 'var(--surface-2)',
                    color: loginMethod === 'password' ? 'var(--teal)' : 'var(--text-sec)'
                  }}
                >
                  Email / Phone + Password
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMethod('otp'); clearFeedback(); }}
                  style={{
                    flex: 1, padding: '7px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                    border: '1px solid',
                    borderColor: loginMethod === 'otp' ? 'var(--teal)' : 'var(--border-col)',
                    background: loginMethod === 'otp' ? 'rgba(13,148,136,0.1)' : 'var(--surface-2)',
                    color: loginMethod === 'otp' ? 'var(--teal)' : 'var(--text-sec)'
                  }}
                >
                  Phone / Gmail OTP
                </button>
              </div>

              {loginMethod === 'password' ? (
                <form onSubmit={handlePasswordLogin}>
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 6 }}>
                      Email or Mobile Number *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        required
                        placeholder="you@gmail.com or 9876543210"
                        value={identifier}
                        onChange={e => setIdentifier(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)' }}>Password *</label>
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        style={{ background: 'transparent', border: 'none', color: 'var(--teal)', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        style={{ ...inputStyle, paddingRight: 38 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(v => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        title={showPassword ? 'Hide password' : 'Show password'}
                        style={eyeButtonStyle}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="rn-signin-btn"
                    style={{ width: '100%', justifyContent: 'center', fontSize: 14, padding: '12px', opacity: submitting ? 0.7 : 1 }}
                  >
                    <ShieldCheck size={16} />
                    {submitting ? 'Authenticating...' : 'Sign In Securely'}
                  </button>
                </form>
              ) : (
                <form onSubmit={otpRequested ? handleVerifyOtp : handleRequestOtp}>
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 6 }}>
                      Mobile Number (10 digits) or Gmail Address *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        required
                        disabled={otpRequested}
                        placeholder="9876543210 or name@gmail.com"
                        value={identifier}
                        onChange={e => setIdentifier(e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  {otpRequested && (
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)' }}>6-Digit Verification Code *</label>
                        <button
                          type="button"
                          onClick={() => { setOtpRequested(false); setOtpCode(''); clearFeedback(); }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--teal)', fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          Change number / resend
                        </button>
                      </div>
                      <div style={{ position: 'relative' }}>
                        <KeyRound size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="Enter 6-digit OTP"
                          value={otpCode}
                          onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          style={{ ...inputStyle, letterSpacing: 4, fontWeight: 700 }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="rn-signin-btn"
                    style={{ width: '100%', justifyContent: 'center', fontSize: 14, padding: '12px', opacity: submitting ? 0.7 : 1 }}
                  >
                    <ShieldCheck size={16} />
                    {submitting
                      ? 'Please wait...'
                      : otpRequested
                        ? 'Verify Code & Sign In'
                        : 'Send 6-Digit Verification Code'}
                  </button>
                </form>
              )}

              {/* Divider + Continue with Google / Gmail */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 12px' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border-col)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border-col)' }} />
              </div>

              {googleClientId ? (
                <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 40 }} />
              ) : (
                <button
                  type="button"
                  onClick={handleGmailQuickClick}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--border-col)',
                    background: 'var(--surface)',
                    color: 'var(--text-primary)',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <GoogleLogoSvg />
                  <span>Continue with Gmail</span>
                </button>
              )}
            </div>
          )}

          {/* FORGOT PASSWORD MODE */}
          {mode === 'forgot' && (
            <form onSubmit={resetRequested ? handleResetPassword : handleRequestReset}>
              <p style={{ fontSize: 12, color: 'var(--text-sec)', marginBottom: 14, lineHeight: 1.5 }}>
                Enter your registered email address or 10-digit mobile number to receive a 6-digit password reset code.
              </p>

              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 6 }}>
                  Registered Email or Phone *
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    required
                    disabled={resetRequested}
                    placeholder="you@gmail.com or 9876543210"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              {resetRequested && (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 6 }}>
                      6-Digit Reset Code *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <KeyRound size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="Enter 6-digit code"
                        value={resetCode}
                        onChange={e => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        style={{ ...inputStyle, letterSpacing: 4, fontWeight: 700 }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 6 }}>
                      New Password (min 6 chars) *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Enter new strong password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        style={{ ...inputStyle, paddingRight: 38 }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(v => !v)}
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        title={showNewPassword ? 'Hide password' : 'Show password'}
                        style={eyeButtonStyle}
                      >
                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="rn-signin-btn"
                style={{ width: '100%', justifyContent: 'center', fontSize: 14, padding: '12px', opacity: submitting ? 0.7 : 1 }}
              >
                <KeyRound size={15} />
                {submitting
                  ? 'Processing...'
                  : resetRequested
                    ? 'Update Password & Sign In'
                    : 'Send Password Reset Code'}
              </button>
            </form>
          )}

          {/* REGISTER MODE */}
          {mode === 'register' && (
            <form onSubmit={handleRegister}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Select Account Type</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
                {Object.entries(ROLE_CONFIG).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedRole(key)}
                    style={{
                      padding: '10px 6px', borderRadius: 10, border: '2px solid', cursor: 'pointer',
                      textAlign: 'center', transition: 'all 0.15s',
                      borderColor: selectedRole === key ? cfg.color : 'var(--border-col)',
                      background: selectedRole === key ? `${cfg.color}15` : 'var(--surface-2)'
                    }}
                  >
                    <div style={{ fontSize: 18, marginBottom: 2 }}>{cfg.emoji}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: selectedRole === key ? cfg.color : 'var(--text-primary)' }}>{cfg.label}</div>
                  </button>
                ))}
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 4 }}>Full Name *</label>
                <div style={{ position: 'relative' }}>
                  <User size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    style={{ ...inputStyle, padding: '10px 12px 10px 34px', fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 4 }}>Email / Gmail Address *</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    required
                    placeholder="name@gmail.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    style={{ ...inputStyle, padding: '10px 12px 10px 34px', fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 4 }}>Mobile Number (10 digits) *</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={phone}
                    onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    style={{ ...inputStyle, padding: '10px 12px 10px 34px', fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 4 }}>Password (min 6 chars) *</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Create strong password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    style={{ ...inputStyle, padding: '10px 38px 10px 34px', fontSize: 13 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(v => !v)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    title={showRegPassword ? 'Hide password' : 'Show password'}
                    style={eyeButtonStyle}
                  >
                    {showRegPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="rn-signin-btn" style={{ width: '100%', justifyContent: 'center', fontSize: 14, padding: '12px', opacity: submitting ? 0.7 : 1 }}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          <div style={{ marginTop: 14, fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
            <ShieldCheck size={13} color="var(--teal)" />
            <span>Protected by bcrypt hashing, OTP rate limiting & role-based access control</span>
          </div>

        </div>
      </div>
    </div>
  );
};
