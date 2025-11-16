

import React from 'react';

interface SuccessScreenProps {
    onNew: () => void;
    onViewDashboard: () => void;
}

const SuccessScreen: React.FC<SuccessScreenProps> = ({ onNew, onViewDashboard }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
      <div className="max-w-lg w-full text-center bg-white dark:bg-slate-800 p-8 sm:p-12 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-500/10">
          <svg className="h-10 w-10 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
        <h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Submission Successful!</h2>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
          Thank you for submitting your organization's training needs. We have received your information and will review it shortly.
        </p>
        
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
                onClick={onViewDashboard}
                className="inline-block w-full sm:w-auto rounded-lg bg-white dark:bg-slate-700 px-6 py-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300 shadow-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
            >
                View My Submissions
            </button>
            <button 
                onClick={onNew}
                className="inline-block w-full sm:w-auto rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors"
            >
                Submit Another Response
            </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessScreen;