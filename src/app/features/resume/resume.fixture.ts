import type { ResumeJson } from './resume.model';

/**
 * A hand-written resume used to verify the renderer without an API key.
 *
 * This is the one place in the codebase where resume content is written by
 * hand. It is a test fixture and is never shown to the user or sent anywhere.
 */
export const RESUME_FIXTURE: ResumeJson = {
  contact: {
    name: 'Jash Mehta',
    email: 'test@example.com',
    phone: '+91 00000 00000',
    location: 'Mumbai, India',
    linkedin: 'linkedin.com/in/example',
    github: 'github.com/example',
  },
  summary:
    'Associate Software Engineer with client-facing delivery experience on a ' +
    'low-code platform, covering requirement discovery, demos and stakeholder ' +
    'management alongside development.',
  skills: [
    { category: 'Languages', items: ['Java', 'JavaScript', 'SQL'] },
    { category: 'Platforms', items: ['Low-code test data management', 'PostgreSQL'] },
  ],
  experience: [
    {
      title: 'Associate Software Engineer',
      company: 'Saint-Gobain INDEC',
      location: 'Mumbai, India',
      startDate: 'Jan 2025',
      endDate: 'Present',
      bullets: [
        'Ran requirement discovery sessions with business stakeholders, turning them into scoped delivery work.',
        'Demonstrated the platform to client teams and handled follow-up questions on scope and fit.',
      ],
    },
    {
      title: 'Programmer',
      company: 'Tata Consultancy Services',
      location: 'Mumbai, India',
      startDate: 'Feb 2022',
      endDate: 'Aug 2023',
      bullets: ['Built and maintained batch processing jobs against a banking data warehouse.'],
    },
  ],
  education: [
    {
      institution: 'NMIMS MPSTME',
      degree: 'B.Tech',
      field: 'Computer Engineering',
      years: '2017 – 2021',
    },
  ],
  certifications: [{ name: 'Example Certification', issuer: 'Example Issuer', year: '2024' }],
};
