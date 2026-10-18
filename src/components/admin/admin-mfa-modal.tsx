'use client';

import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Mail,
  QrCode,
  ArrowRight,
  RotateCcw,
  Loader2,
  X,
  Copy,
  Check,
  Smartphone,
  AlertTriangle,
  Lock,
} from 'lucide-react';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  adminEmail?: string;
};

type ViewState =
  | 'INIT_CHECK'
  | 'SEND_OTP'
  | 'VERIFY_OTP'
  | 'TOTP_SETUP'
  | 'TOTP_ENTRY'
  | 'RESET_CONFIRM'
  | 'RESET_OTP_ENTRY'
  | 'SUCCESS';

export function AdminMfaModal({ isOpen, onClose, adminEmail }: Props) {
  const [view, setView] = useState<ViewState>('INIT_CHECK');
  const [email, setEmail] = useState<string>(adminEmail || '');
  const [otpCode, setOtpCode] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // 60-second resend cooldown and 10-minute lockout states
  const [countdown, setCountdown] = useState<number>(0);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendLockSeconds, setResendLockSeconds] = useState<number>(0);

  // 60s cooldown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  // 10-minute lockout timer
  useEffect(() => {
    if (resendLockSeconds <= 0) return;
    const interval = setInterval(() => {
      setResendLockSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendLockSeconds]);

  // Reset all state when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      setError('');
      setInfoMessage('');
      setOtpCode('');
      setTotpCode('');
      setIsResending(false);
      checkInitialStatus();
    } else {
      setView('INIT_CHECK');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // 1. Initial check: Does user have MFA configured or need first-time setup?
  const checkInitialStatus = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/mfa/initiate', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize administrative verification.');
      }
      if (data.data?.email) setEmail(data.data.email);

      if (data.data?.step === 'SETUP_REQUIRED') {
        setView('SEND_OTP');
      } else {
        setView('TOTP_ENTRY');
      }
    } catch (err: any) {
      setError(err.message || 'Error checking administrative privileges.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Dispatch OTP email (for SETUP or RESET)
  const handleSendOtp = async (reason: 'SETUP' | 'RESET' = 'SETUP', isResend = false) => {
    if (isResend) {
      if (countdown > 0 || resendLockSeconds > 0) return;
      setIsResending(true);
    } else {
      setLoading(true);
    }
    setError('');
    setInfoMessage('');
    try {
      const res = await fetch('/api/admin/mfa/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          setResendLockSeconds(600); // 10 minutes lock
        }
        throw new Error(data.error || 'Failed to dispatch verification code.');
      }

      setCountdown(60); // 60s cooldown
      const remainingInfo = data.data?.remainingAttempts !== undefined
        ? ` (${data.data.remainingAttempts} resends remaining)`
        : '';
      const devOtpNote = data.data?.devOtp ? ` [Dev Code: ${data.data.devOtp}]` : '';
      setInfoMessage(`A 6-digit code was sent to ${data.data?.email || email}${remainingInfo}${devOtpNote}`);
      if (reason === 'SETUP') {
        setView('VERIFY_OTP');
      } else {
        setView('RESET_OTP_ENTRY');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code.');
    } finally {
      setLoading(false);
      setIsResending(false);
    }
  };

  // 3. Verify setup OTP & fetch QR code
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError('Please enter the complete 6-digit code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/mfa/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to verify code.');
      }

      setQrCodeDataUrl(data.data?.qrCodeDataUrl || '');
      setManualSecret(data.data?.manualSecret || '');
      setOtpCode('');
      setView('TOTP_SETUP');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 4. Verify Google Authenticator TOTP token
  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpCode.trim() || totpCode.trim().length !== 6) {
      setError('Please enter the 6-digit code from Google Authenticator.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/mfa/verify-totp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: totpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid authenticator code.');
      }

      setView('SUCCESS');
      setTimeout(() => {
        window.location.href = data.data?.redirectUrl || '/admin/analytics';
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify the code.');
    } finally {
      setLoading(false);
    }
  };

  // 5. Verify Reset OTP and wipe MFA record
  const handleVerifyResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit reset confirmation code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/mfa/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset Authenticator credentials.');
      }

      setOtpCode('');
      setTotpCode('');
      setInfoMessage('Authenticator credentials reset successfully! Starting fresh setup...');
      setTimeout(() => {
        setView('SEND_OTP');
      }, 800);
    } catch (err: any) {
      setError(err.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyManualSecret = () => {
    if (!manualSecret) return;
    navigator.clipboard.writeText(manualSecret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-md animate-in fade-in duration-200'>
      <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 sm:p-7 overflow-hidden'>
        {/* Top Header */}
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2.5'>
            <div className='h-9 w-9 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center'>
              <ShieldCheck className='h-5 w-5' />
            </div>
            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                Admin Dual-Factor Auth
              </h3>
              <p className='text-xs text-gray-400 dark:text-gray-500'>
                Google Authenticator (TOTP) Verification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 text-xs font-medium flex items-start gap-2'>
            <AlertTriangle className='h-4 w-4 shrink-0 mt-0.5' />
            <span>{error}</span>
          </div>
        )}

        {/* Global Info Banner */}
        {infoMessage && (
          <div className='mt-4 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-400 text-xs font-medium'>
            {infoMessage}
          </div>
        )}

        {/* 1. Loading / Initial check */}
        {view === 'INIT_CHECK' && (
          <div className='py-12 flex flex-col items-center justify-center text-center space-y-3'>
            <Loader2 className='h-8 w-8 text-blue-600 animate-spin' />
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Verifying administrative credentials...
            </p>
          </div>
        )}

        {/* 2. First-time Setup: Prompt to send OTP */}
        {view === 'SEND_OTP' && (
          <div className='mt-5 space-y-4 text-center'>
            <div className='mx-auto h-14 w-14 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center'>
              <ShieldAlert className='h-7 w-7' />
            </div>
            <div>
              <h4 className='font-bold text-gray-900 dark:text-white text-base'>
                Initial MFA Setup Required
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed'>
                To protect administrative governance, you must bind your account with Google Authenticator.
                We will email a 6-digit verification code to:
              </p>
              <div className='mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs font-mono font-semibold text-gray-800 dark:text-gray-200'>
                <Mail className='h-3.5 w-3.5 text-blue-500' />
                <span>{email || 'Your Registered Admin Email'}</span>
              </div>
            </div>

            <div className='pt-2 flex flex-col gap-2'>
              <button
                type='button'
                onClick={() => handleSendOtp('SETUP')}
                disabled={loading}
                className='w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
              >
                {loading ? (
                  <>
                    <Loader2 className='h-4 w-4 animate-spin' />
                    <span>Sending Code...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className='h-4 w-4' />
                  </>
                )}
              </button>
              <button
                type='button'
                onClick={onClose}
                className='w-full py-2 rounded-xl text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* 3. Enter Setup OTP */}
        {view === 'VERIFY_OTP' && (
          <form onSubmit={handleVerifyOtp} className='mt-5 space-y-4'>
            <div className='text-center'>
              <div className='mx-auto h-12 w-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2'>
                <Mail className='h-6 w-6' />
              </div>
              <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                Enter Email Verification Code
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                Enter the 6-digit code dispatched to <span className='font-mono font-bold'>{email}</span>
              </p>
            </div>

            <div>
              <input
                type='text'
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder='000000'
                autoFocus
                className='w-full text-center text-2xl font-mono font-bold tracking-widest py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 transition-all'
              />
            </div>

            <div className='space-y-2 pt-1'>
              <button
                type='submit'
                disabled={loading || otpCode.length !== 6}
                className='w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
              >
                {loading ? <Loader2 className='h-4 w-4 animate-spin' /> : <KeyRound className='h-4 w-4' />}
                <span>Verify & Generate QR Code</span>
              </button>
              <div className='flex items-center justify-between text-xs text-gray-500 pt-1'>
                <button
                  type='button'
                  onClick={() => handleSendOtp('SETUP', true)}
                  disabled={loading || isResending || countdown > 0 || resendLockSeconds > 0}
                  className={`inline-flex items-center gap-1.5 transition-colors font-semibold ${
                    countdown > 0 || resendLockSeconds > 0 || loading || isResending
                      ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                      : 'text-blue-600 dark:text-blue-400 hover:underline'
                  }`}
                >
                  {isResending ? (
                    <>
                      <Loader2 className='h-3.5 w-3.5 animate-spin' />
                      <span>Sending code...</span>
                    </>
                  ) : resendLockSeconds > 0 ? (
                    <>
                      <Lock className='h-3.5 w-3.5 text-rose-500' />
                      <span className='text-rose-500'>
                        Resend locked ({Math.floor(resendLockSeconds / 60)}m {resendLockSeconds % 60}s)
                      </span>
                    </>
                  ) : countdown > 0 ? (
                    <span>Resend code in {countdown}s</span>
                  ) : (
                    <span>Resend code</span>
                  )}
                </button>
                <button
                  type='button'
                  onClick={() => setView('SEND_OTP')}
                  className='hover:underline'
                >
                  Back
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 4. Display QR Code & Confirm initial TOTP */}
        {view === 'TOTP_SETUP' && (
          <form onSubmit={handleVerifyTotp} className='mt-4 space-y-4'>
            <div className='text-center'>
              <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                Scan with Google Authenticator
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                Open Google Authenticator on your phone, tap (+), and scan this QR code:
              </p>
            </div>

            {/* QR Code Container */}
            <div className='flex justify-center'>
              <div className='p-3 bg-white rounded-2xl shadow-inner border border-gray-200'>
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt='Google Authenticator QR'
                    className='w-44 h-44 object-contain rounded-lg'
                  />
                ) : (
                  <div className='w-44 h-44 flex items-center justify-center'>
                    <Loader2 className='h-6 w-6 animate-spin text-gray-400' />
                  </div>
                )}
              </div>
            </div>

            {/* Manual Secret Key */}
            {manualSecret && (
              <div className='p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2'>
                <div className='min-w-0'>
                  <span className='text-[10px] text-gray-400 block font-semibold uppercase'>
                    Manual Key (if camera unavailable)
                  </span>
                  <p className='font-mono text-xs font-bold text-gray-800 dark:text-gray-200 truncate'>
                    {manualSecret}
                  </p>
                </div>
                <button
                  type='button'
                  onClick={handleCopyManualSecret}
                  className='px-2.5 py-1 rounded-lg bg-white dark:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 flex items-center gap-1 shrink-0 hover:bg-gray-100'
                >
                  {copiedSecret ? <Check className='h-3.5 w-3.5 text-emerald-500' /> : <Copy className='h-3.5 w-3.5' />}
                  <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {/* Confirm 6-digit Authenticator code */}
            <div>
              <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 text-center'>
                Enter 6-digit code shown in Authenticator
              </label>
              <input
                type='text'
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder='000000'
                className='w-full text-center text-xl font-mono font-bold tracking-widest py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 transition-all'
              />
            </div>

            <button
              type='submit'
              disabled={loading || totpCode.length !== 6}
              className='w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
            >
              {loading ? <Loader2 className='h-4 w-4 animate-spin' /> : <ShieldCheck className='h-4 w-4' />}
              <span>Confirm & Enter Admin Panel</span>
            </button>
          </form>
        )}

        {/* 5. Returning Login: Enter Google Authenticator TOTP */}
        {view === 'TOTP_ENTRY' && (
          <form onSubmit={handleVerifyTotp} className='mt-5 space-y-4'>
            <div className='text-center'>
              <div className='mx-auto h-12 w-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2'>
                <Smartphone className='h-6 w-6' />
              </div>
              <h4 className='font-bold text-gray-900 dark:text-white text-base'>
                Enter Authenticator Code
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed'>
                Open Google Authenticator on your registered device and provide the 6-digit dynamic passcode for <span className='font-bold'>{email}</span>
              </p>
            </div>

            <div>
              <input
                type='text'
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder='000000'
                autoFocus
                className='w-full text-center text-2xl font-mono font-bold tracking-widest py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 transition-all'
              />
            </div>

            <div className='space-y-2 pt-1'>
              <button
                type='submit'
                disabled={loading || totpCode.length !== 6}
                className='w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
              >
                {loading ? <Loader2 className='h-4 w-4 animate-spin' /> : <ShieldCheck className='h-4 w-4' />}
                <span>Verify & Enter Admin Panel</span>
              </button>

              <div className='pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs'>
                <button
                  type='button'
                  onClick={() => setView('RESET_CONFIRM')}
                  className='text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-semibold'
                >
                  <RotateCcw className='h-3.5 w-3.5' />
                  <span>Lost access? Reset Authenticator</span>
                </button>
                <button
                  type='button'
                  onClick={onClose}
                  className='text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 6. Reset Confirmation Prompt */}
        {view === 'RESET_CONFIRM' && (
          <div className='mt-5 space-y-4 text-center'>
            <div className='mx-auto h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center'>
              <AlertTriangle className='h-6 w-6' />
            </div>
            <div>
              <h4 className='font-bold text-gray-900 dark:text-white text-base'>
                Reset Google Authenticator?
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed'>
                This will revoke your existing Authenticator binding. For security, we will dispatch a reset authorization code to your registered admin email:
              </p>
              <p className='mt-2 font-mono text-xs font-bold text-gray-800 dark:text-gray-200'>
                {email}
              </p>
            </div>

            <div className='pt-2 flex flex-col gap-2'>
              <button
                type='button'
                onClick={() => handleSendOtp('RESET')}
                disabled={loading}
                className='w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 hover:bg-amber-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
              >
                {loading ? <Loader2 className='h-4 w-4 animate-spin' /> : <RotateCcw className='h-4 w-4' />}
                <span>Send Reset Authorization Code</span>
              </button>
              <button
                type='button'
                onClick={() => setView('TOTP_ENTRY')}
                className='w-full py-2 rounded-xl text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
              >
                Back to Code Entry
              </button>
            </div>
          </div>
        )}

        {/* 7. Enter Reset OTP */}
        {view === 'RESET_OTP_ENTRY' && (
          <form onSubmit={handleVerifyResetOtp} className='mt-5 space-y-4'>
            <div className='text-center'>
              <div className='mx-auto h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2'>
                <RotateCcw className='h-6 w-6' />
              </div>
              <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                Confirm Authenticator Reset
              </h4>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                Enter the 6-digit reset code sent to <span className='font-mono font-bold'>{email}</span>
              </p>
            </div>

            <div>
              <input
                type='text'
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder='000000'
                autoFocus
                className='w-full text-center text-2xl font-mono font-bold tracking-widest py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:border-amber-500 transition-all'
              />
            </div>

            <div className='space-y-2 pt-1'>
              <button
                type='submit'
                disabled={loading || otpCode.length !== 6}
                className='w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 hover:bg-amber-700 flex items-center justify-center gap-2 transition-all disabled:opacity-50'
              >
                {loading ? <Loader2 className='h-4 w-4 animate-spin' /> : <RotateCcw className='h-4 w-4' />}
                <span>Verify & Reset Authenticator</span>
              </button>
              <div className='flex items-center justify-between text-xs text-gray-500 pt-1'>
                <button
                  type='button'
                  onClick={() => handleSendOtp('RESET', true)}
                  disabled={loading || isResending || countdown > 0 || resendLockSeconds > 0}
                  className={`inline-flex items-center gap-1.5 transition-colors font-semibold ${
                    countdown > 0 || resendLockSeconds > 0 || loading || isResending
                      ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                      : 'text-amber-600 dark:text-amber-400 hover:underline'
                  }`}
                >
                  {isResending ? (
                    <>
                      <Loader2 className='h-3.5 w-3.5 animate-spin' />
                      <span>Sending reset code...</span>
                    </>
                  ) : resendLockSeconds > 0 ? (
                    <>
                      <Lock className='h-3.5 w-3.5 text-rose-500' />
                      <span className='text-rose-500'>
                        Resend locked ({Math.floor(resendLockSeconds / 60)}m {resendLockSeconds % 60}s)
                      </span>
                    </>
                  ) : countdown > 0 ? (
                    <span>Resend reset code in {countdown}s</span>
                  ) : (
                    <span>Resend reset code</span>
                  )}
                </button>
                <button
                  type='button'
                  onClick={() => setView('TOTP_ENTRY')}
                  className='hover:underline'
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 8. Success Screen */}
        {view === 'SUCCESS' && (
          <div className='py-10 text-center space-y-3'>
            <div className='mx-auto h-14 w-14 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center animate-in zoom-in-50 duration-300'>
              <Check className='h-7 w-7' />
            </div>
            <h4 className='font-extrabold text-gray-900 dark:text-white text-base'>
              Authentication Verified!
            </h4>
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              Access granted. Redirecting to DhanAI Admin Panel...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
