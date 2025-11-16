export interface User {
  name: string;
  email: string;
  provider: 'google' | 'microsoft';
}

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
  detailedField: string;
  specialization: string;
  trainingType: TrainingType | null;
  qualificationLevel?: string;
  targetGroup: string;
  traineeCount: number;
  preferredYears: string[];
}

export interface FormData {
  submissionId?: string;
  submissionDate?: string;
  organizationName: string;
  organizationType: string;
  organizationSector: string;
  employeeCount: string;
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
  employeeCount: string;
  location: Location;
}

export interface DirectoryOrg {
  id: string;
  name: string;
  type: string;
  sector: string;
  employeeCount: string;
  location: Location;
  officialEmailDomains?: string[];
}
