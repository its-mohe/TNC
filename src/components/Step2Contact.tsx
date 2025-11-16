import React from 'react';
import { useFormContext } from 'react-hook-form';
import ChevronLeftIcon from './icons/ChevronLeftIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';
import ExclamationCircleIcon from './icons/ExclamationCircleIcon';

interface Step2Props {
  onNext: () => void;
  onBack: () => void;
}

const MAX_JUSTIFICATION_LENGTH = 2000;

const Step2Contact: React.FC<Step2Props> = ({ onNext, onBack }) => {
  const { register, watch, formState: { errors } } = useFormContext();
  
  const justification = watch('justification', '');

  const getBorderClass = (fieldName: string) => {
    return errors[fieldName] ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300 dark:border-slate-600';
  }
  
  const formInputStyles = `block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500`;

  const justificationLength = justification.length;
  const charsRemaining = MAX_JUSTIFICATION_LENGTH - justificationLength;

  let charCountColor = 'text-slate-500 dark:text-slate-400';
  if (charsRemaining < 0) {
      charCountColor = 'text-red-600 dark:text-red-500 font-medium';
  } else if (charsRemaining <= 100) {
      charCountColor = 'text-yellow-600 dark:text-yellow-500';
  }


  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Justification & Contact</h2>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Provide the rationale for these training needs and a primary contact person for this submission.
      </p>

      <div className="mt-8 space-y-6">
        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-800/50">
          <div>
            <label htmlFor="justification" className="block text-base font-semibold text-slate-800 dark:text-slate-100">
                Justification / Rationale
            </label>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Explain why this training is important for your organization or community.</p>
          </div>
          <textarea
            id="justification"
            rows={5}
            {...register('justification')}
            className={`mt-4 ${formInputStyles} border-slate-300 dark:border-slate-600`}
            placeholder="e.g., To address skills gaps in emerging technologies..."
            maxLength={MAX_JUSTIFICATION_LENGTH}
            aria-describedby="justification-char-count"
          />
          <div className="mt-2 text-right text-sm">
            <span id="justification-char-count" className={charCountColor} aria-live="polite">
              {justificationLength}/{MAX_JUSTIFICATION_LENGTH} characters
            </span>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-800/50">
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">Contact Person</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Provide the details of a person we can contact regarding this submission.</p>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
                <div>
                    <label htmlFor="contactName" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name<span className="text-red-500 ml-1">*</span></label>
                    <div className="relative mt-1">
                        <input
                            type="text"
                            id="contactName"
                            {...register('contactName', { required: "Full name is required." })}
                            className={`${formInputStyles} ${getBorderClass('contactName')} ${errors.contactName ? 'pr-10' : ''}`}
                        />
                        {errors.contactName && (
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                                <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                            </div>
                        )}
                    </div>
                    {errors.contactName && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.contactName.message as string}</p>}
                </div>
                <div>
                    <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email Address<span className="text-red-500 ml-1">*</span></label>
                    <div className="relative mt-1">
                        <input
                            type="email"
                            id="contactEmail"
                            {...register('contactEmail', { 
                                required: "Email address is required.",
                                pattern: {
                                    value: /^\S+@\S+\.\S+$/,
                                    message: "Please enter a valid email address."
                                }
                             })}
                            className={`${formInputStyles} ${getBorderClass('contactEmail')} ${errors.contactEmail ? 'pr-10' : ''}`}
                        />
                         {errors.contactEmail && (
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                                <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                            </div>
                        )}
                    </div>
                    {errors.contactEmail && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.contactEmail.message as string}</p>}
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="contactPhone" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number<span className="text-red-500 ml-1">*</span></label>
                    <div className="relative mt-1">
                        <input
                            type="tel"
                            id="contactPhone"
                            {...register('contactPhone', { required: "Phone number is required." })}
                            className={`${formInputStyles} ${getBorderClass('contactPhone')} ${errors.contactPhone ? 'pr-10' : ''}`}
                        />
                        {errors.contactPhone && (
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                                <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                            </div>
                        )}
                    </div>
                    {errors.contactPhone && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.contactPhone.message as string}</p>}
                </div>
            </div>
        </div>
      </div>

      <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
        <button
          onClick={onBack}
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-6 py-3 text-base font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
        >
          <ChevronLeftIcon className="mr-2 h-5 w-5" />
          Back
        </button>
        <button
          onClick={onNext}
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-7 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
        >
          Next: Review
          <ChevronRightIcon className="ml-2 h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default Step2Contact;