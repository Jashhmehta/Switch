import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import { emptyProfile, type Profile } from '../models/profile.model';
import {
  readCertifications,
  readEducation,
  readEmployment,
  readFacts,
  readSkills,
  writeSkills,
} from '../models/profile.parse';
import { ToastService } from './toast.service';

type ProfileRow = Database['public']['Tables']['profile']['Row'];

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    location: row.location ?? '',
    linkedinUrl: row.linkedin_url ?? '',
    githubUrl: row.github_url ?? '',
    headline: row.headline ?? '',
    yearsExperience: row.years_experience,
    currentCtc: row.current_ctc ?? '',
    targetCtc: row.target_ctc ?? '',
    noticePeriod: row.notice_period ?? '',
    facts: readFacts(row.facts),
    employment: readEmployment(row.employment),
    education: readEducation(row.education),
    skills: readSkills(row.skills),
    certifications: readCertifications(row.certifications),
    honestGaps: row.honest_gaps,
  };
}

/** Empty text is stored as null rather than as an empty string. */
function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly toast = inject(ToastService);

  /**
   * The single profile row, or a blank one when it has not been created yet.
   * There is one user, and RLS limits the table to their own row.
   */
  async get(): Promise<Profile> {
    const { data, error } = await supabase
      .from('profile')
      .select('*')
      .limit(1)
      .maybeSingle<ProfileRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the profile', error));
    }
    return data ? mapProfile(data) : emptyProfile();
  }

  async save(profile: Profile): Promise<Profile> {
    const payload = {
      full_name: orNull(profile.fullName),
      email: orNull(profile.email),
      phone: orNull(profile.phone),
      location: orNull(profile.location),
      linkedin_url: orNull(profile.linkedinUrl),
      github_url: orNull(profile.githubUrl),
      headline: orNull(profile.headline),
      years_experience: profile.yearsExperience,
      current_ctc: orNull(profile.currentCtc),
      target_ctc: orNull(profile.targetCtc),
      notice_period: orNull(profile.noticePeriod),
      facts: profile.facts,
      employment: profile.employment,
      education: profile.education,
      skills: writeSkills(profile.skills),
      certifications: profile.certifications,
      honest_gaps: profile.honestGaps,
    };

    // owner_id defaults to auth.uid() on insert, so it is never sent.
    const query = profile.id
      ? supabase.from('profile').update(payload).eq('id', profile.id)
      : supabase.from('profile').insert(payload);

    const { data, error } = await query.select('*').single<ProfileRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the profile', error));
    }
    return mapProfile(data);
  }
}
