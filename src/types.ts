
export interface User {
  name: string;
  email: string;
  provider: 'google' | 'microsoft';
}

// Kept for DB read compatibility in App.tsx
export enum TrainingType {
  MNQF = 'MNQF',
  SHORT_TERM = 'Short Term',
}

export interface Location {
  atoll: string;
  island: string;
}

export interface TrainingRequirement {
  id: string;
  mainField: string;
  narrowField: string;
  detailedField: string;
  specialization: string;
  occupation: string;
  qualificationLevel?: string;
  targetGroup: string;
  traineeCount: number;
  preferredYears: string[];
  status?: string;
}

export interface FormData {
  submissionId?: string;
  submissionDate?: string;
  organizationName: string;
  organizationType: string;
  organizationSector: string;
  organizationLocation: Location;
  trainingRequirements: TrainingRequirement[];
  justification: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  subOfficeName?: string;
  type: string;
  sector: string;
  location: Location;
  verificationStatus?: 'pending_verification' | 'verified' | 'rejected';
  rejectionReason?: string;
}

export interface DirectoryOrg {
  id: string;
  name: string;
  type: string;
  sector: string;
  location: Location;
  officialEmailDomains?: string[];
}

export interface TNRCycle {
  id: string;
  name: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  associatedTrainingYears: number[];
}
