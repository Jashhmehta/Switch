import { describe, expect, it } from 'vitest';
import {
  validateResume,
  violationsAsFeedback,
  type SourceFacts,
} from '../../../../api/resume-validation';
import type { ResumeJson } from '../../../../api/resume.model';

/**
 * The nine rules from docs/RESUME_REFERENCE_EXAMPLES.md. Rules 5 and 7,
 * invented skills and banned claims, are the ones that matter: they are the
 * mechanical form of "never add anything extra just to match the keywords".
 */

const FACTS: SourceFacts = {
  titles: ['Associate Software Engineer', 'Programmer'],
  companies: ['Saint-Gobain INDEC', 'Tata Consultancy Services'],
  dates: ['Jan 2025', 'Present', 'Feb 2022', 'Aug 2023', '2017', '2021'],
  skills: ['Angular', 'NestJS', 'GraphQL', 'SQL Server'],
  prose:
    'Ran requirement elicitation workshops with non-technical users. Built the proof of ' +
    'concept that secured sign off. Delivered with Angular 18 and NestJS. Managed 3 ' +
    'stakeholder groups.',
};

function resume(overrides: Partial<ResumeJson> = {}): ResumeJson {
  return {
    contact: {
      name: 'Jash Mehta',
      email: 'test@example.com',
      phone: '+91 00000 00000',
      location: 'Mumbai, India',
    },
    summary:
      'Business-facing engineer who sits between non-technical users and the engineers. ' +
      'Runs requirement elicitation workshops. Built the proof of concept that secured sign off.',
    skills: [{ category: 'Business Analysis', items: ['Angular', 'GraphQL'] }],
    experience: [
      {
        title: 'Associate Software Engineer',
        company: 'Saint-Gobain INDEC',
        startDate: 'Jan 2025',
        endDate: 'Present',
        bullets: ['Ran requirement elicitation workshops with non-technical users.'],
      },
    ],
    education: [{ institution: 'NMIMS MPSTME', degree: 'B.Tech', years: '2017 - 2021' }],
    certifications: [],
    ...overrides,
  };
}

function rulesHit(json: ResumeJson): number[] {
  return [...new Set(validateResume(json, FACTS).map((v) => v.rule))].sort((a, b) => a - b);
}

describe('validateResume', () => {
  it('passes a resume built only from the profile', () => {
    expect(validateResume(resume(), FACTS)).toEqual([]);
  });

  it('rule 1: rejects an em dash', () => {
    const json = resume({ summary: 'A bridge — and a proof. Second. Third.' });
    expect(rulesHit(json)).toContain(1);
  });

  it('rule 2: rejects a changed designation', () => {
    const json = resume();
    json.experience[0].title = 'Senior Business Analyst';
    const hit = validateResume(json, FACTS);
    expect(hit.some((v) => v.rule === 2)).toBe(true);
    expect(hit.find((v) => v.rule === 2)?.message).toContain('Senior Business Analyst');
  });

  it('rule 3: rejects a changed employer', () => {
    const json = resume();
    json.experience[0].company = 'Saint-Gobain Abrasives Ltd';
    expect(rulesHit(json)).toContain(3);
  });

  it('rule 4: rejects a changed date', () => {
    const json = resume();
    json.experience[0].startDate = 'Jan 2023';
    expect(rulesHit(json)).toContain(4);
  });

  it('rule 5: rejects an invented skill, naming it', () => {
    const json = resume({
      skills: [{ category: 'Platforms', items: ['Angular', 'Kubernetes'] }],
    });
    const hit = validateResume(json, FACTS).filter((v) => v.rule === 5);
    expect(hit).toHaveLength(1);
    expect(hit[0].message).toContain('Kubernetes');
  });

  it('rule 5: accepts a skill that only appears in the prose', () => {
    const json = resume({
      skills: [{ category: 'Platforms', items: ['proof of concept'] }],
    });
    expect(validateResume(json, FACTS).filter((v) => v.rule === 5)).toEqual([]);
  });

  it('rule 6: rejects a figure that is nowhere in the source', () => {
    const json = resume();
    json.experience[0].bullets = ['Cut processing time by 47% across the test suite.'];
    const hit = validateResume(json, FACTS).filter((v) => v.rule === 6);
    expect(hit.length).toBeGreaterThan(0);
    expect(hit[0].message).toContain('47');
  });

  it('rule 6: allows a figure that is in the source', () => {
    const json = resume();
    json.experience[0].bullets = ['Managed 3 stakeholder groups through to sign off.'];
    expect(validateResume(json, FACTS).filter((v) => v.rule === 6)).toEqual([]);
  });

  it('rule 6: ignores the phone number', () => {
    expect(validateResume(resume(), FACTS).filter((v) => v.rule === 6)).toEqual([]);
  });

  it.each([
    ['RFP', 'Owned the RFP response end to end.'],
    ['tender', 'Supported the tender submission.'],
    ['BRD', 'Authored the BRD for the platform.'],
    ['CBAP', 'CBAP certified analyst.'],
    ['AWS Certified', 'AWS Certified Solutions Architect.'],
    ['MBA', 'MBA in operations.'],
  ])('rule 7: rejects a banned claim (%s)', (_label, bullet) => {
    const json = resume();
    json.experience[0].bullets = [bullet];
    expect(rulesHit(json)).toContain(7);
  });

  it('rule 7: rejects a banned job title in the designation', () => {
    const json = resume();
    json.experience[0].title = 'Business Analyst';
    expect(rulesHit(json)).toContain(7);
  });

  it('rule 7: allows the positioning headline to say Business Analyst', () => {
    // The headline is not part of ResumeJson; only experience[].title is the
    // designation, and the summary may describe the work without claiming the
    // title. This guards against over-blocking.
    const json = resume({
      summary:
        'Acts as the bridge between business users and engineers. Runs requirement ' +
        'elicitation workshops. Built the proof of concept that secured sign off.',
    });
    expect(validateResume(json, FACTS).filter((v) => v.rule === 7)).toEqual([]);
  });

  it('rule 8: flags a bullet over 320 characters', () => {
    const json = resume();
    json.experience[0].bullets = ['Ran workshops. '.repeat(30)];
    expect(rulesHit(json)).toContain(8);
  });

  it('rule 9: flags a summary outside three to five sentences', () => {
    expect(rulesHit(resume({ summary: 'One sentence only.' }))).toContain(9);
    expect(rulesHit(resume({ summary: 'A. B. C. D. E. F.' }))).toContain(9);
  });
});

describe('violationsAsFeedback', () => {
  it('tells the model to remove the claim rather than invent around it', () => {
    const json = resume({ skills: [{ category: 'Platforms', items: ['Kubernetes'] }] });
    const feedback = violationsAsFeedback(validateResume(json, FACTS));
    expect(feedback).toContain('Rule 5');
    expect(feedback).toContain('Kubernetes');
    expect(feedback).toContain('remove the offending claim');
  });
});
