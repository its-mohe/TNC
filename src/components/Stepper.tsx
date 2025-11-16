import React from 'react';
import CheckIcon from './icons/CheckIcon';

interface StepperProps {
  currentStep: number;
  steps: string[];
}

const Stepper: React.FC<StepperProps> = ({ currentStep, steps }) => {
  const totalSteps = steps.length;
  return (
    <nav aria-label="Progress">
      <ol role="list" className="flex items-center">
        {steps.map((stepName, stepIdx) => {
          const stepNumber = stepIdx + 1;
          const isCompleted = currentStep > stepNumber;
          const isCurrent = currentStep === stepNumber;

          return (
            <React.Fragment key={stepName}>
              <li className="relative flex-shrink-0">
                <div className="flex flex-col items-center w-24">
                  {isCompleted ? (
                     <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 transition-colors">
                        <CheckIcon className="h-6 w-6 text-white" />
                     </span>
                  ) : isCurrent ? (
                     <span className="relative flex h-10 w-10 items-center justify-center" aria-current="step">
                        <span className="absolute h-full w-full rounded-full border-2 border-indigo-600" />
                        <span className="relative block h-3 w-3 rounded-full bg-indigo-600" />
                     </span>
                  ) : (
                     <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-gray-300 transition-colors">
                        <span className="h-3 w-3 rounded-full bg-gray-300 transition-colors" />
                     </span>
                  )}
                   <p className={`mt-3 text-sm font-medium text-center ${isCurrent ? 'text-indigo-600' : 'text-gray-500'}`}>
                    {stepName}
                  </p>
                </div>
              </li>
              {stepIdx < steps.length - 1 && (
                <div className={`flex-auto border-t-2 transition-colors ${isCompleted ? 'border-indigo-600' : 'border-gray-200'}`} />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

export default Stepper;
