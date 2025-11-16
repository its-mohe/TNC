import React, { useMemo, useId, useState, useRef, useEffect, useCallback } from 'react';
import { useFormContext, Controller } from 'react-hook-form';
import { get } from 'react-hook-form';
import { TrainingRequirement, TrainingType } from '../types';
import TrashIcon from './icons/TrashIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import Tooltip from './Tooltip';
import ExclamationCircleIcon from './icons/ExclamationCircleIcon';

interface Props {
  index: number;
  removeRequirement: (index: number) => void;
  isRemovable: boolean;
  formErrors: any; // react-hook-form errors object
  isOpen: boolean;
  onToggle: () => void;
  mainTrainingFields: string[];
  detailedTrainingFields: Record<string, string[]>;
  qualificationLevels: string[];
  targetGroups: string[];
  trainingYears: string[];
}

const TrainingRequirementForm: React.FC<Props> = ({
  index,
  removeRequirement,
  isRemovable,
  formErrors,
  isOpen,
  onToggle,
  mainTrainingFields,
  detailedTrainingFields,
  qualificationLevels,
  targetGroups,
  trainingYears,
}) => {
  const { register, control, watch, setValue, getFieldState } = useFormContext();
  const baseId = useId();
  const [isDetailedFieldOpen, setIsDetailedFieldOpen] = useState(false);
  const detailedFieldWrapperRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  
  const requirement = watch(`trainingRequirements.${index}`);

  // Reset detailed field and specialization when main field changes to prevent data inconsistency
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setValue(`trainingRequirements.${index}.detailedField`, '', { shouldValidate: true });
    setValue(`trainingRequirements.${index}.specialization`, '');
  }, [requirement.mainField, index, setValue]);


  const handleTrainingTypeChange = (type: TrainingType) => {
    setValue(`trainingRequirements.${index}.trainingType`, type, { shouldValidate: true });
    if (type === TrainingType.SHORT_TERM) {
      setValue(`trainingRequirements.${index}.qualificationLevel`, '', { shouldValidate: true });
    }
  };
  
  const currentDetailedFields = useMemo(() => {
    return requirement.mainField ? detailedTrainingFields[requirement.mainField] || [] : [];
  }, [requirement.mainField, detailedTrainingFields]);

  // Logic for detailed field combobox
  const filteredDetailedFields = useMemo(() => {
    if (!requirement.detailedField) {
        return currentDetailedFields;
    }
    return currentDetailedFields.filter(field =>
        field.toLowerCase().includes(requirement.detailedField.toLowerCase())
    );
  }, [currentDetailedFields, requirement.detailedField]);

  const isNewDetailedField = useMemo(() => {
    const trimmedInput = requirement.detailedField.trim();
    if (!trimmedInput) return false;
    return !currentDetailedFields.some(field => field.toLowerCase() === trimmedInput.toLowerCase());
  }, [currentDetailedFields, requirement.detailedField]);
  
  const selectDetailedField = (field: string) => {
    setValue(`trainingRequirements.${index}.detailedField`, field, { shouldValidate: true });
    setIsDetailedFieldOpen(false);
  };

  const handleDocumentClick = useCallback((event: MouseEvent) => {
    if (detailedFieldWrapperRef.current && !detailedFieldWrapperRef.current.contains(event.target as Node)) {
        setIsDetailedFieldOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleDocumentClick);
    return () => {
      document.removeEventListener('mousedown', handleDocumentClick);
    };
  }, [handleDocumentClick]);

  const getFieldError = (fieldName: string) => {
      return get(formErrors, `trainingRequirements.${index}.${fieldName}`);
  }

  const getBorderClass = (fieldName: string) => {
    return getFieldError(fieldName) ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300 dark:border-slate-600';
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeRequirement(index);
  };

  const requirementTitle = useMemo(() => {
    if (requirement.detailedField) {
      return requirement.detailedField;
    }
    return 'New Requirement';
  }, [requirement.detailedField]);

  const formInputStyles = `block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500`;


  return (
    <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden transition-shadow hover:shadow-md">
       <button
        type="button"
        className="w-full flex justify-between items-center p-4 sm:p-5 text-left"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`requirement-content-${baseId}`}
      >
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            Requirement #{index + 1}
            <span className="text-indigo-600 dark:text-indigo-400 font-medium ml-2">
                : {requirementTitle}
            </span>
          </h3>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 ml-4">
          {isRemovable && (
            <div
              onClick={handleRemove}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleRemove(e as any); }}
              role="button"
              tabIndex={0}
              className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-100 dark:hover:bg-red-500/10 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500 transition-colors"
              aria-label={`Remove Requirement #${index + 1}`}
            >
              <TrashIcon className="w-5 h-5" />
            </div>
          )}
          <ChevronDownIcon className={`w-6 h-6 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>
      
      {isOpen && (
        <div id={`requirement-content-${baseId}`} className="p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
              {/* Main Training Field */}
              <div>
                <div className="flex items-center">
                    <label htmlFor={`mainField-${baseId}`} className="text-sm font-medium text-slate-700 dark:text-slate-300">Main Training Field<span className="text-red-500 ml-1">*</span></label>
                    <Tooltip text="Select the broad category your training request falls under, e.g., 'Information Technology'." />
                </div>
                 <div className="relative mt-1">
                    <select
                      id={`mainField-${baseId}`}
                      {...register(`trainingRequirements.${index}.mainField`, { required: "Main training field is required." })}
                      className={`${formInputStyles} ${getBorderClass('mainField')} ${getFieldError('mainField') ? 'pr-10' : ''}`}
                    >
                      <option value="">Select a field</option>
                      {mainTrainingFields.map(field => <option key={field} value={field}>{field}</option>)}
                    </select>
                    {getFieldError('mainField') && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                        </div>
                    )}
                </div>
                {getFieldError('mainField') && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{getFieldError('mainField').message}</p>}
              </div>
              
              {/* Detailed Training Field */}
              <div ref={detailedFieldWrapperRef}>
                <div className="flex items-center">
                    <label htmlFor={`detailedField-${baseId}`} className="text-sm font-medium text-slate-700 dark:text-slate-300">Detailed Training Field<span className="text-red-500 ml-1">*</span></label>
                    <Tooltip text="Choose a more specific area within the main field, e.g., 'Cybersecurity'." />
                </div>
                <div className="relative mt-1">
                    <input
                      type="text"
                      id={`detailedField-${baseId}`}
                      {...register(`trainingRequirements.${index}.detailedField`, { required: "Detailed training field is required." })}
                      onFocus={() => setIsDetailedFieldOpen(true)}
                      disabled={!requirement.mainField}
                      className={`${formInputStyles} disabled:bg-slate-100 dark:disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed ${getBorderClass('detailedField')} ${getFieldError('detailedField') ? 'pr-10' : ''}`}
                      placeholder="Select or type a field"
                      autoComplete="off"
                    />
                    {getFieldError('detailedField') && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                        </div>
                    )}
                    {isDetailedFieldOpen && requirement.mainField && (
                        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white dark:bg-slate-800 py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-slate-700 focus:outline-none sm:text-sm">
                            {filteredDetailedFields.map(field => (
                                <li
                                    key={field}
                                    onClick={() => selectDetailedField(field)}
                                    role="option"
                                    aria-selected={field === requirement.detailedField}
                                    className="relative cursor-pointer select-none py-2 pl-3 pr-9 text-slate-900 dark:text-slate-100 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500"
                                >
                                    <span className="block truncate">{field}</span>
                                </li>
                            ))}
                            {isNewDetailedField && filteredDetailedFields.length === 0 && (
                                <li
                                    onClick={() => selectDetailedField(requirement.detailedField)}
                                    className="relative cursor-pointer select-none py-2 pl-3 pr-9 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500"
                                >
                                    <span className="block truncate font-medium">
                                        Add "{requirement.detailedField}"
                                    </span>
                                </li>
                            )}
                        </ul>
                    )}
                </div>
                {getFieldError('detailedField') && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{getFieldError('detailedField').message}</p>}
              </div>

              {/* Specialization */}
              <div className="md:col-span-2">
                <label htmlFor={`specialization-${baseId}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Specialization <span className="text-slate-400 dark:text-slate-500">(Optional)</span></label>
                <input
                  type="text"
                  id={`specialization-${baseId}`}
                  {...register(`trainingRequirements.${index}.specialization`)}
                  className={`mt-1 ${formInputStyles} border-slate-300 dark:border-slate-600`}
                  placeholder="e.g., Frontend Development, Pastry Arts, etc."
                />
              </div>

              {/* Training Type */}
              <Controller
                name={`trainingRequirements.${index}.trainingType`}
                control={control}
                rules={{ required: "Training type must be selected."}}
                render={({ field, fieldState }) => (
                  <div className={`md:col-span-2 rounded-lg`}>
                      <div className="flex items-center">
                        <label id={`trainingType-label-${baseId}`} className="text-sm font-medium text-slate-700 dark:text-slate-300">Training Type<span className="text-red-500 ml-1">*</span></label>
                        {fieldState.error && <ExclamationCircleIcon className="h-5 w-5 text-red-500 ml-2" aria-hidden="true" />}
                        <Tooltip text="Specify if the training leads to a formal MNQF qualification or is a non-accredited short course." />
                      </div>
                      <div role="radiogroup" aria-labelledby={`trainingType-label-${baseId}`}
                        className={`mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 p-1 rounded-lg ${fieldState.error ? 'ring-2 ring-red-400' : ''}`}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={field.value === TrainingType.MNQF}
                          onClick={() => handleTrainingTypeChange(TrainingType.MNQF)}
                          className={`px-4 py-3 text-sm font-medium rounded-lg border text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${field.value === TrainingType.MNQF ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                        >
                          <span className="block font-semibold">MNQF</span>
                          <span className={`block text-xs ${field.value === TrainingType.MNQF ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-400'}`}>Maldives National Qualifications Framework</span>
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={field.value === TrainingType.SHORT_TERM}
                          onClick={() => handleTrainingTypeChange(TrainingType.SHORT_TERM)}
                          className={`px-4 py-3 text-sm font-medium rounded-lg border text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${field.value === TrainingType.SHORT_TERM ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                        >
                          <span className="block font-semibold">Short Term</span>
                          <span className={`block text-xs ${field.value === TrainingType.SHORT_TERM ? 'text-indigo-200' : 'text-slate-500 dark:text-slate-400'}`}>Non-accredited short courses</span>
                        </button>
                      </div>
                    {fieldState.error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{fieldState.error.message}</p>}
                  </div>
                )}
              />
              
              {/* Qualification Level (Conditional) */}
              {requirement.trainingType === TrainingType.MNQF && (
                <div className="md:col-span-2">
                  <label htmlFor={`qualificationLevel-${baseId}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Qualification Level<span className="text-red-500 ml-1">*</span></label>
                  <div className="relative mt-1">
                    <select
                        id={`qualificationLevel-${baseId}`}
                        {...register(`trainingRequirements.${index}.qualificationLevel`, {
                            validate: value => (requirement.trainingType === TrainingType.MNQF && !!value) || "Qualification level is required for MNQF type."
                        })}
                        className={`${formInputStyles} ${getBorderClass('qualificationLevel')} ${getFieldError('qualificationLevel') ? 'pr-10' : ''}`}
                    >
                        <option value="">Select a level</option>
                        {qualificationLevels.map(level => <option key={level} value={level}>{level}</option>)}
                    </select>
                    {getFieldError('qualificationLevel') && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                        </div>
                    )}
                  </div>
                  {getFieldError('qualificationLevel') && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{getFieldError('qualificationLevel').message}</p>}
                </div>
              )}
              
              {/* Target Group */}
              <div>
                <div className="flex items-center">
                    <label htmlFor={`targetGroup-${baseId}`} className="text-sm font-medium text-slate-700 dark:text-slate-300">Target Group<span className="text-red-500 ml-1">*</span></label>
                    <Tooltip text="Identify the primary audience for this training, e.g., 'School Leavers' or 'Industry Professionals'." />
                </div>
                <div className="relative mt-1">
                    <select
                      id={`targetGroup-${baseId}`}
                      {...register(`trainingRequirements.${index}.targetGroup`, { required: "Target group is required." })}
                      className={`${formInputStyles} ${getBorderClass('targetGroup')} ${getFieldError('targetGroup') ? 'pr-10' : ''}`}
                    >
                      <option value="">Select a group</option>
                      {targetGroups.map(group => <option key={group} value={group}>{group}</option>)}
                    </select>
                     {getFieldError('targetGroup') && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                        </div>
                    )}
                </div>
                {getFieldError('targetGroup') && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{getFieldError('targetGroup').message}</p>}
              </div>
              
              {/* Number of Trainees */}
              <div>
                <label htmlFor={`traineeCount-${baseId}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Number of Trainees<span className="text-red-500 ml-1">*</span></label>
                <div className="relative mt-1">
                    <input
                      type="number"
                      id={`traineeCount-${baseId}`}
                      {...register(`trainingRequirements.${index}.traineeCount`, { required: true, valueAsNumber: true, min: 1 })}
                      min="1"
                      className={`${formInputStyles} ${getBorderClass('traineeCount')} ${getFieldError('traineeCount') ? 'pr-10' : ''}`}
                    />
                     {getFieldError('traineeCount') && (
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                            <ExclamationCircleIcon className="h-5 w-5 text-red-500" aria-hidden="true" />
                        </div>
                    )}
                </div>
                {getFieldError('traineeCount') && <p className="mt-1 text-sm text-red-600 dark:text-red-400">Number of trainees is required.</p>}
              </div>
              
              {/* Preferred Years */}
              <Controller
                name={`trainingRequirements.${index}.preferredYears`}
                control={control}
                rules={{ required: "At least one preferred year must be selected." }}
                render={({ field, fieldState }) => (
                  <fieldset className={`md:col-span-2 rounded-lg`}>
                    <div className={`p-3 rounded-lg ${fieldState.error ? 'ring-2 ring-red-400' : ''}`}>
                      <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center">
                        <span>Preferred Training Year(s)<span className="text-red-500 ml-1">*</span></span>
                        {fieldState.error && <ExclamationCircleIcon className="h-5 w-5 text-red-500 ml-2" aria-hidden="true" />}
                      </legend>
                      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-3">
                        {trainingYears.map(year => (
                          <div key={year} className="relative flex items-start">
                            <div className="flex h-6 items-center">
                                <input
                                id={`year-${year}-${baseId}`}
                                type="checkbox"
                                value={year}
                                checked={field.value?.includes(year)}
                                onChange={(e) => {
                                    const currentYears = field.value || [];
                                    const newYears = e.target.checked
                                    ? [...currentYears, year]
                                    : currentYears.filter((y: string) => y !== year);
                                    field.onChange(newYears);
                                }}
                                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-600 bg-white dark:bg-slate-900 dark:checked:bg-indigo-600"
                                />
                            </div>
                            <div className="ml-3 text-sm leading-6">
                                <label htmlFor={`year-${year}-${baseId}`} className="text-slate-900 dark:text-slate-100">{year}</label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {fieldState.error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{fieldState.error.message}</p>}
                  </fieldset>
                )}
              />
            </div>
        </div>
      )}
    </div>
  );
};

export default TrainingRequirementForm;