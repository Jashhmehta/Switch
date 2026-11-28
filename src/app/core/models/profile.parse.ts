import type { EducationEntry, EmploymentEntry, ProfileFact, SkillGroup } from './profile.model';

/**
 * These columns are jsonb, so the database cannot promise their shape. Each
 * reader takes whatever is there and returns something the form can edit,
 * dropping only what it cannot make sense of.
 */

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asText(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
}

function asTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asText).filter((entry) => entry.length > 0) : [];
}

export function readFacts(value: unknown): ProfileFact[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) {
      return [];
    }
    return [
      {
        id: asText(record['id']) || crypto.randomUUID(),
        category: asText(record['category']),
        text: asText(record['text']),
        tags: asTextList(record['tags']),
      },
    ];
  });
}

export function readEmployment(value: unknown): EmploymentEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) {
      return [];
    }
    return [
      {
        company: asText(record['company']),
        title: asText(record['title']),
        client: asText(record['client']),
        location: asText(record['location']),
        start: asText(record['start']),
        end: asText(record['end']),
        bullets: asTextList(record['bullets']),
      },
    ];
  });
}

export function readEducation(value: unknown): EducationEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    const record = asRecord(entry);
    if (!record) {
      return [];
    }
    return [
      {
        degree: asText(record['degree']),
        field: asText(record['field']),
        institute: asText(record['institute']),
        start: asText(record['start']),
        end: asText(record['end']),
        grade: asText(record['grade']),
      },
    ];
  });
}

/** Stored as an object of heading to list, edited as an ordered array. */
export function readSkills(value: unknown): SkillGroup[] {
  const record = asRecord(value);
  if (!record) {
    return [];
  }
  return Object.entries(record).map(([name, skills]) => ({
    name,
    skills: asTextList(skills),
  }));
}

export function writeSkills(groups: SkillGroup[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const group of groups) {
    const name = group.name.trim();
    if (name.length > 0) {
      out[name] = group.skills;
    }
  }
  return out;
}

/**
 * Certifications have no stated shape. Plain strings are kept as they are, and
 * an object is reduced to its most name-like field so nothing is lost silently.
 */
export function readCertifications(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    if (typeof entry === 'string') {
      return entry.length > 0 ? [entry] : [];
    }
    const record = asRecord(entry);
    if (!record) {
      return [];
    }
    const label = asText(record['name']) || asText(record['title']) || asText(record['text']);
    return label.length > 0 ? [label] : [];
  });
}
