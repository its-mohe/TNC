import React from 'react';
import LogoutIcon from './icons/LogoutIcon';
import ExclamationTriangleIcon from './icons/ExclamationTriangleIcon';

interface VerificationStatusProps {
  status: 'pending' | 'rejected';
  orgName: string;
  reason?: string;
  onLogout: () => void;
}

const ClockIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
  </svg>
);

const VerificationStatus: React.FC<VerificationStatusProps> = ({ status, orgName, reason, onLogout }) => {
  const isPending = status === 'pending';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">
      <header className="bg-white dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 backdrop-blur-md sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
              Training Needs Registration
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Ministry of Higher Education, Labour and Skills Development
            </p>
          </div>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
          >
            <LogoutIcon className="w-5 h-5" />
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-white dark:bg-slate-800/50 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          {isPending ? (
            <>
              <div className="bg-amber-500 px-8 py-6 flex items-center gap-4">
                <ClockIcon className="w-10 h-10 text-white flex-shrink-0" />
                <div>
                  <h2 className="text-xl font-bold text-white">Your Registration Is Under Review</h2>
                  <p className="text-amber-100 text-sm mt-1">An administrator will verify your details shortly.</p>
                </div>
              </div>
              <div className="p-8">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">
                    Organization
                  </p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">{orgName}</p>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm">
                  Thank you for registering with the Training Needs Registration system. Your organization has been submitted for verification and is currently under review by the Ministry.
                </p>
                <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed text-sm">
                  You will receive an email notification once the review is complete. If you have any questions, please contact the Ministry of Higher Education, Labour and Skills Development directly.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-rose-600 px-8 py-6 flex items-center gap-4">
                <ExclamationTriangleIcon className="w-10 h-10 text-white flex-shrink-0" />
                <div>
                  <h2 className="text-xl font-bold text-white">Registration Not Approved</h2>
                  <p className="text-rose-200 text-sm mt-1">Your organization could not be verified at this time.</p>
                </div>
              </div>
              <div className="p-8">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">
                    Organization
                  </p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">{orgName}</p>
                </div>
                {reason && (
                  <div className="mb-6 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg p-4">
                    <p className="text-xs font-semibold uppercase tracking-widest text-rose-600 dark:text-rose-400 mb-2">
                      Reason for Rejection
                    </p>
                    <p className="text-sm text-rose-800 dark:text-rose-200 leading-relaxed">{reason}</p>
                  </div>
                )}
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm">
                  Unfortunately, your organization registration was not approved. Please review the reason above and contact the Ministry of Higher Education, Labour and Skills Development for further assistance or to resubmit your registration.
                </p>
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
        <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default VerificationStatus;
