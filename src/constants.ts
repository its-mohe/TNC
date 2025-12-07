
import { FormData, TrainingType, TNRCycle } from './types';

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

export const getSubmissionStatus = (activeCycle: TNRCycle | null) => {
  const now = new Date();

  if (!activeCycle) {
    return {
      isOpen: false,
      message: 'Submissions are currently not open. Please check back later.',
      shortMessage: 'Submissions Closed',
      variant: 'danger' as const,
      deadline: 'N/A',
      daysRemaining: null,
      cycleName: null,
    };
  }
  
  const { startDate, endDate, name } = activeCycle;
  const deadline = endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  
  if (now < startDate) {
    const openingDate = startDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return {
      isOpen: false,
      message: `Submissions for ${name} will open on ${openingDate}.`,
      shortMessage: 'Opening Soon',
      variant: 'warning' as const,
      deadline,
      daysRemaining: null,
      cycleName: name,
    };
  }

  if (now > endDate) {
    return {
      isOpen: false,
      message: `The submission period for ${name} has ended. The deadline was ${deadline}.`,
      shortMessage: 'Submissions Closed',
      variant: 'danger' as const,
      deadline,
      daysRemaining: null,
      cycleName: name,
    };
  }
  
  // Submissions are open
  const timeDiff = endDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
  
  if (daysRemaining <= 14) {
    return {
      isOpen: true,
      message: `Submissions for ${name} are open and will close in ${daysRemaining} day(s) on ${deadline}.`,
      shortMessage: `Submissions Closing Soon!`,
      variant: 'warning' as const,
      deadline,
      daysRemaining,
      cycleName: name,
    };
  }
  
  return {
    isOpen: true,
    message: `Submissions for ${name} are open until ${deadline}.`,
    shortMessage: 'Submissions Open',
    variant: 'success' as const,
    deadline,
    daysRemaining,
    cycleName: name,
  };
};
