import { FormData, TrainingType } from './types';

export const getInitialSubmissionData = (): Omit<FormData, 'organizationName' | 'organizationType' | 'organizationSector' | 'organizationLocation'> => ({
  trainingRequirements: [
    {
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
    },
  ],
  justification: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
});

export const getSubmissionStatus = (submissionStartDate?: Date | null, submissionEndDate?: Date | null) => {
  const now = new Date();

  if (!submissionStartDate || !submissionEndDate) {
    return {
      isOpen: false,
      message: 'Submission period is not configured.',
      shortMessage: 'Submissions Closed',
      variant: 'danger' as const,
      deadline: 'N/A',
      daysRemaining: null,
    };
  }
  
  const deadline = submissionEndDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  
  if (now < submissionStartDate) {
    const openingDate = submissionStartDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return {
      isOpen: false,
      message: `Submissions are currently closed. The portal will open on ${openingDate}.`,
      shortMessage: 'Submissions Opening Soon',
      variant: 'warning' as const,
      deadline,
      daysRemaining: null,
    };
  }

  if (now > submissionEndDate) {
    return {
      isOpen: false,
      message: `The submission period has ended. The deadline was ${deadline}.`,
      shortMessage: 'Submissions Closed',
      variant: 'danger' as const,
      deadline,
      daysRemaining: null,
    };
  }
  
  // Submissions are open
  const timeDiff = submissionEndDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
  
  if (daysRemaining <= 14) {
    return {
      isOpen: true,
      message: `Submissions are open and will close in ${daysRemaining} day(s) on ${deadline}.`,
      shortMessage: `Submissions Closing Soon!`,
      variant: 'warning' as const,
      deadline,
      daysRemaining,
    };
  }
  
  return {
    isOpen: true,
    message: `Submissions are open until ${deadline}.`,
    shortMessage: 'Submissions Are Open',
    variant: 'success' as const,
    deadline,
    daysRemaining,
  };
};