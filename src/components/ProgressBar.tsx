import React from 'react';
import CheckIcon from './icons/CheckIcon';

interface ProgressBarProps {
  currentStep: number;
  steps: string[];
  goToStep: (step: number) => void;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ currentStep, steps, goToStep }) => {
  return (
    <div className="w-full px-4 sm:px-0">
      <ul className="relative flex w-full justify-between">
        {/* Base line */}
        <div className="absolute left-0 top-3.5 h-0.5 w-full bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
        
        {/* Progress line */}
        <div
            className="absolute left-0 top-3.5 h-0.5 bg-indigo-600 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />
        
        {steps.map((stepName, stepIdx) => {
          const stepNumber = stepIdx + 1;
          const isCompleted = currentStep > stepNumber;
          const isCurrent = currentStep === stepNumber;
          const isClickable = isCompleted;

          const handleStepClick = () => {
            if (isClickable) {
              goToStep(stepNumber);
            }
          };

          return (
            <li key={stepName} className="relative">
              <div
                onClick={handleStepClick}
                className={`flex flex-col items-center text-center w-28 ${isClickable ? 'cursor-pointer group' : 'cursor-default'}`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900 z-10">
                  {isCompleted ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 group-hover:bg-indigo-700 transition-colors">
                        <CheckIcon className="h-5 w-5 text-white" />
                    </div>
                  ) : isCurrent ? (
                     <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-indigo-600 bg-white dark:bg-slate-900">
                        <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800">
                        <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                    </div>
                  )}
                </div>
                <p className={`mt-3 text-sm font-medium ${isCurrent ? 'text-indigo-600 dark:text-indigo-400' : isCompleted ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {stepName}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ProgressBar;