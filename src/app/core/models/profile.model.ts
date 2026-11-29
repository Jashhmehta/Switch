import type { Database } from '../supabase/database.types';

type EmploymentRow = Database['public']['Tables']['employment']['Row'];
type EducationRow = Database['public']['Tables']['education']['Row'];
type CertificationRow = Database['public']['Tables']['certifications']['Row'];
type SkillRow = Database['public']['Tables']['skills']['Row'];

/** The single profile row: who the user is and what they are available for. */
export interface Profile {
  /** Null until the single row has been created. */
  id: string | null;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  headline: string;
  currentCtc: string;
  targetCtc: string;
  noticePeriod: string;
  noticePeriodDays: number | null;
  openToRelocate: boolean;
  preferredLocations: string[];
  updatedAt: string | null;
}

export interface Employment {
  id: string;
  company: string;
  title: string;
  employmentType: string;
  location: string;
  workMode: string;
  /** ISO date, the 1st of the start month. */
  startDate: string;
  /** ISO date, the 1st of the last month worked. Null while current. */
  endDate: string | null;
  isCurrent: boolean;
  description: string;
  countsTowardExperience: boolean;
  sortOrder: number;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startYear: number | null;
  endYear: number | null;
  grade: string;
  sortOrder: number;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issuedOn: string | null;
  expiresOn: string | null;
  credentialId: string;
  credentialUrl: string;
  sortOrder: number;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: string;
  sortOrder: number;
}

/** What the editors send; the row's own id and owner are never sent. */
export type EmploymentInput = Omit<Employment, 'id'>;
export type EducationInput = Omit<Education, 'id'>;
export type CertificationInput = Omit<Certification, 'id'>;
export type SkillInput = Omit<Skill, 'id'>;

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Visiting',
  'Freelance',
] as const;

export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'] as const;

export const PROFICIENCY_LEVELS = ['Working', 'Proficient', 'Advanced'] as const;

/** Text is stored as null rather than as an empty string. */
export function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function mapEmployment(row: EmploymentRow): Employment {
  return {
    id: row.id,
    company: row.company,
    title: row.title,
    employmentType: row.employment_type ?? '',
    location: row.location ?? '',
    workMode: row.work_mode ?? '',
    startDate: row.start_date,
    endDate: row.end_date,
    isCurrent: row.is_current,
    description: row.description ?? '',
    countsTowardExperience: row.counts_toward_experience,
    sortOrder: row.sort_order,
  };
}

export function mapEducation(row: EducationRow): Education {
  return {
    id: row.id,
    institution: row.institution,
    degree: row.degree ?? '',
    field: row.field ?? '',
    startYear: row.start_year,
    endYear: row.end_year,
    grade: row.grade ?? '',
    sortOrder: row.sort_order,
  };
}

export function mapCertification(row: CertificationRow): Certification {
  return {
    id: row.id,
    name: row.name,
    issuer: row.issuer ?? '',
    issuedOn: row.issued_on,
    expiresOn: row.expires_on,
    credentialId: row.credential_id ?? '',
    credentialUrl: row.credential_url ?? '',
    sortOrder: row.sort_order,
  };
}

export function mapSkill(row: SkillRow): Skill {
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? '',
    proficiency: row.proficiency ?? '',
    sortOrder: row.sort_order,
  };
}

export function emptyProfile(): Profile {
  return {
    id: null,
    fullName: '',
    email: '',
    phone: '',
    location: '',
    linkedinUrl: '',
    githubUrl: '',
    headline: '',
    currentCtc: '',
    targetCtc: '',
    noticePeriod: '',
    noticePeriodDays: null,
    openToRelocate: false,
    preferredLocations: [],
    updatedAt: null,
  };
}

export function emptyEmployment(): EmploymentInput {
  return {
    company: '',
    title: '',
    employmentType: 'Full-time',
    location: '',
    workMode: '',
    startDate: '',
    endDate: null,
    isCurrent: false,
    description: '',
    countsTowardExperience: true,
    sortOrder: 0,
  };
}

export function emptyEducation(): EducationInput {
  return {
    institution: '',
    degree: '',
    field: '',
    startYear: null,
    endYear: null,
    grade: '',
    sortOrder: 0,
  };
}

export function emptyCertification(): CertificationInput {
  return {
    name: '',
    issuer: '',
    issuedOn: null,
    expiresOn: null,
    credentialId: '',
    credentialUrl: '',
    sortOrder: 0,
  };
}

export const CAREER_CONTEXT_HELPER =
  'This is the narrative behind your profile: how your work maps onto the roles ' +
  'you are applying for, and what you must never claim. Resume generation reads ' +
  'this alongside your profile. Keep it honest.';

export const EXPERIENCE_FLAG_HINT =
  'Turn this off for a concurrent role so months are not double-counted.';

export const DESCRIPTION_PLACEHOLDER =
  'Write what you actually did, at length, in plain language. This is source ' +
  'material for resume generation, not resume prose.';
