import React from 'react';
import { useFormContext } from 'react-hook-form';
import { FormData, TrainingType, OrganizationProfile } from '../types';
import ChevronLeftIcon from './icons/ChevronLeftIcon';

interface Step3Props {
  organizationProfile: OrganizationProfile;
  onBack: () => void;
  onSubmit: () => void;
  goToStep: (step: number) => void;
}

const DetailItem: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="px-4 py-5 sm:px-6 sm:grid sm:grid-cols-3 sm:gap-4 even:bg-slate-50 dark:even:bg-slate-800/50">
    <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
    <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100 sm:mt-0 sm:col-span-2 font-medium">{value || <span className="text-slate-400 dark:text-slate-500">Not provided</span>}</dd>
  </div>
);

const Step3Review: React.FC<Step3Props> = ({ organizationProfile, onBack, onSubmit, goToStep }) => {
  const { getValues } = useFormContext<FormData>();
  const formData = getValues();

  const orgDisplayName = organizationProfile.subOfficeName
    ? `${organizationProfile.name} - ${organizationProfile.subOfficeName}`
    : organizationProfile.name;

  return (
    <div>
      <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Review & Submit</h2>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Please review all the information carefully before submitting. You can edit any section by clicking the "Edit" link.
      </p>

      {/* Organization Profile Section */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-lg font-bold text-indigo-700 dark:text-indigo-400">Organization Profile</h3>
        </div>
        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
            <dl className="divide-y divide-slate-200 dark:divide-slate-700">
                <DetailItem label="Organization Name" value={orgDisplayName} />
                <DetailItem label="Organization Type" value={organizationProfile.type} />
                <DetailItem label="Primary Sector" value={organizationProfile.sector} />
                <DetailItem label="Number of Employees" value={organizationProfile.employeeCount} />
                <DetailItem label="Location" value={`${organizationProfile.location.island}, ${organizationProfile.location.atoll}`} />
            </dl>
        </div>
      </div>


      {/* Training Requirements Section */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-lg font-bold text-indigo-700 dark:text-indigo-400">Training Requirements</h3>
            <button onClick={() => goToStep(1)} className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">Edit</button>
        </div>
        <div className="space-y-6">
          {formData.trainingRequirements.map((req, index) => (
            <div key={req.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-white dark:bg-slate-800/50 p-4 sm:px-6">
                <h4 className="font-semibold text-slate-800 dark:text-slate-100">Requirement #{index + 1}: <span className="text-indigo-600 dark:text-indigo-400">{req.detailedField}</span></h4>
              </div>
              <dl className="border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700">
                <DetailItem label="Main Field" value={req.mainField} />
                <DetailItem label="Detailed Field" value={req.detailedField} />
                <DetailItem label="Specialization" value={req.specialization} />
                <DetailItem label="Training Type" value={req.trainingType} />
                {req.trainingType === TrainingType.MNQF && <DetailItem label="Qualification Level" value={req.qualificationLevel} />}
                <DetailItem label="Target Group" value={req.targetGroup} />
                <DetailItem label="Number of Trainees" value={req.traineeCount} />
                <DetailItem label="Preferred Years" value={req.preferredYears.join(', ')} />
              </dl>
            </div>
          ))}
        </div>
      </div>

      {/* Justification Section */}
      <div className="mt-8">
         <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-lg font-bold text-indigo-700 dark:text-indigo-400">Justification & Contact</h3>
            <button onClick={() => goToStep(2)} className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">Edit</button>
        </div>
        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
            <dl className="divide-y divide-slate-200 dark:divide-slate-700">
                <DetailItem label="Justification" value={<p className="whitespace-pre-wrap">{formData.justification || 'Not provided'}</p>} />
                <DetailItem label="Contact Name" value={formData.contactName} />
                <DetailItem label="Contact Email" value={formData.contactEmail} />
                <DetailItem label="Contact Phone" value={formData.contactPhone} />
            </dl>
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
          onClick={onSubmit}
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-8 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
        >
          Submit Application
        </button>
      </div>
    </div>
  );
};

export default Step3Review;