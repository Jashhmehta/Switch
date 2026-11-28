/** A single supporting fact that resume generation may draw on. */
export interface ProfileFact {
  id: string;
  category: string;
  text: string;
  tags: string[];
}

export interface EmploymentEntry {
  company: string;
  title: string;
  client: string;
  location: string;
  start: string;
  end: string;
  bullets: string[];
}

export interface EducationEntry {
  degree: string;
  field: string;
  institute: string;
  start: string;
  end: string;
  grade: string;
}

/** Skills grouped by heading, for example "Business Analysis": [...]. */
export interface SkillGroup {
  name: string;
  skills: string[];
}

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
  yearsExperience: number | null;
  currentCtc: string;
  targetCtc: string;
  noticePeriod: string;
  facts: ProfileFact[];
  employment: EmploymentEntry[];
  education: EducationEntry[];
  skills: SkillGroup[];
  certifications: string[];
  honestGaps: string[];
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
    yearsExperience: null,
    currentCtc: '',
    targetCtc: '',
    noticePeriod: '',
    facts: [],
    employment: [],
    education: [],
    skills: [],
    certifications: [],
    honestGaps: [],
  };
}

export function emptyFact(): ProfileFact {
  return { id: crypto.randomUUID(), category: '', text: '', tags: [] };
}

export function emptyEmployment(): EmploymentEntry {
  return {
    company: '',
    title: '',
    client: '',
    location: '',
    start: '',
    end: '',
    bullets: [],
  };
}

export function emptyEducation(): EducationEntry {
  return { degree: '', field: '', institute: '', start: '', end: '', grade: '' };
}

export function emptySkillGroup(): SkillGroup {
  return { name: '', skills: [] };
}

export const HONEST_GAPS_HINT = 'These are the things resume generation will never claim you have.';
