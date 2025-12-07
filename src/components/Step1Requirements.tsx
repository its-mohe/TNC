import React, { useState, useEffect, useRef } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import TrainingRequirementForm from './TrainingRequirementForm';
import PlusIcon from './icons/PlusIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';

interface Step1Props {
  onNext: () => void;
  mainTrainingFields: string[];
  narrowTrainingFields: { name: string; mainField: string }[];
  detailedTrainingFields: { name: string; narrowField: string }[];
  specializations: { name: string; detailedFieldName: string }[];
  qualificationLevels: string[];
  targetGroups: string[];
  trainingYears: string[];
}

const Step1Requirements: React.FC<Step1Props> = ({
  onNext,
  mainTrainingFields,
  narrowTrainingFields,
  detailedTrainingFields,
  specializations,
  qualificationLevels,
  targetGroups,
  trainingYears,
}) => {
  const { control, formState: { errors } } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "trainingRequirements",
    keyName: "keyId", // To avoid conflicts with `id` from the database
  });

  const [openRequirements, setOpenRequirements] = useState<number[]>([0]);
  const prevReqCountRef = useRef(fields.length);

  useEffect(() => {
    if (fields.length > prevReqCountRef.current) {
      const lastIndex = fields.length - 1;
      setOpenRequirements([lastIndex]); // Focus on the newly added requirement
    }
    prevReqCountRef.current = fields.length;
  }, [fields.length]);

  const addRequirement = () => {
    append({
      id: crypto.randomUUID(),
      mainField: '',
      narrowField: '',
      detailedField: '',
      specialization: '',
      trainingType: null,
      qualificationLevel: '',
      targetGroup: '',
      traineeCount: 1,
      preferredYears: [],
    });
  };

  const toggleRequirement = (index: number) => {
    setOpenRequirements(prevOpen => 
      prevOpen.includes(index)
        ? prevOpen.filter(i => i !== index)
        : [...prevOpen, index]
    );
  };

  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Training Needs Details</h2>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Add one or more training requirements. Each requirement should detail a specific skill gap you want to address.
      </p>

      <div className="mt-8 space-y-4">
        {fields.map((field, index) => (
          <TrainingRequirementForm
            key={field.keyId}
            index={index}
            removeRequirement={remove}
            isRemovable={fields.length > 1}
            formErrors={errors}
            isOpen={openRequirements.includes(index)}
            onToggle={() => toggleRequirement(index)}
            mainTrainingFields={mainTrainingFields}
            narrowTrainingFields={narrowTrainingFields}
            detailedTrainingFields={detailedTrainingFields}
            specializations={specializations}
            qualificationLevels={qualificationLevels}
            targetGroups={targetGroups}
            trainingYears={trainingYears}
          />
        ))}
      </div>

      <div className="mt-8">
        <button
          onClick={addRequirement}
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          Add Another Requirement
        </button>
      </div>

      <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-700 flex justify-end items-center">
        <button
          onClick={onNext}
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-7 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors dark:focus:ring-offset-slate-900"
        >
          Next: Justification & Contact
          <ChevronRightIcon className="ml-2 h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default Step1Requirements;