import React, { useState, useRef, useEffect } from 'react';
import ChevronLeftIcon from './icons/ChevronLeftIcon';
import MailIcon from './icons/MailIcon';

interface OtpVerificationProps {
  email: string;
  onVerifySuccess: (otp: string) => Promise<boolean>;
  onBack: () => void;
  onResend: () => Promise<void>;
}

const RESEND_TIMEOUT = 60; // seconds

const OtpVerification: React.FC<OtpVerificationProps> = ({ email, onVerifySuccess, onBack, onResend }) => {
  const [otp, setOtp] = useState<string[]>(new Array(6).fill(''));
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_TIMEOUT);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(timer => timer - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = e.target;
    if (isNaN(Number(value))) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };
  
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pasteData = e.clipboardData.getData('text').slice(0, 6);
      if (/^\d{6}$/.test(pasteData)) {
          const newOtp = pasteData.split('');
          setOtp(newOtp);
          inputRefs.current[5]?.focus();
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const enteredOtp = otp.join('');
    if (enteredOtp.length < 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setIsVerifying(true);
    const success = await onVerifySuccess(enteredOtp);
    if (!success) {
        // The global error handler in App.tsx will display a message.
        // We just reset the form here for the user to retry.
        setOtp(new Array(6).fill(''));
        inputRefs.current[0]?.focus();
    }
    setIsVerifying(false);
  };
  
  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError('');
    setOtp(new Array(6).fill(''));
    inputRefs.current[0]?.focus();
    await onResend();
    setResendTimer(RESEND_TIMEOUT);
  };

  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4 relative">
      <div className="absolute top-0 left-0 p-4 sm:p-6">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5" />
          Back
        </button>
      </div>
      <main className="max-w-md w-full">
        <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/10">
                <MailIcon className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h1 className="mt-6 text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
                Check your email
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-400">
                We've sent a 6-digit code to <span className="font-semibold text-slate-800 dark:text-white">{email}</span>. Please enter it below to verify.
            </p>
        </div>

        <div className="mt-10 bg-white dark:bg-slate-800/50 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col items-center">
                <label htmlFor="otp-1" className="sr-only">Enter your 6-digit OTP</label>
                <div className="flex justify-center gap-2 sm:gap-4" onPaste={handlePaste}>
                {otp.map((digit, index) => (
                    <input
                    key={index}
                    id={`otp-${index + 1}`}
                    // Fix: Ensure ref callback does not return a value by using a block statement.
                    ref={el => { inputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleChange(e, index)}
                    onKeyDown={e => handleKeyDown(e, index)}
                    className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl sm:text-3xl font-bold rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border transition-colors bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${error ? 'border-red-400' : 'border-slate-300 dark:border-slate-600'}`}
                    autoComplete="one-time-code"
                    required
                    />
                ))}
                </div>
            </div>

            {error && <p className="mt-4 text-center text-sm text-red-600 dark:text-red-400">{error}</p>}
            
            <button
              type="submit"
              disabled={isVerifying}
              className="mt-8 w-full inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-5 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-wait"
            >
                {isVerifying ? 'Verifying...' : 'Verify Email'}
            </button>
          </form>
        </div>

        <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Didn't receive the code?{' '}
          <button
            onClick={handleResend}
            disabled={resendTimer > 0}
            className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 disabled:text-slate-400 disabled:cursor-not-allowed disabled:no-underline"
          >
            {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
          </button>
        </div>
      </main>
      <footer className="absolute bottom-0 text-center py-6 text-sm text-slate-500 dark:text-slate-400 w-full">
        <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default OtpVerification;