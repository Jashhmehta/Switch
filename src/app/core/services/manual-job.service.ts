import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { ManualJobInput, ManualJobResult } from '../models/job.model';
import { ToastService } from './toast.service';

/**
 * The generated Args type omits an absent optional rather than nulling it, so
 * an empty field has to become undefined, not null.
 */
function orUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Adding a job that reached the user outside the sweeps.
 *
 * The write goes through a single Postgres function rather than two inserts
 * from here. A job row with no application behind it would be worse than a
 * failed save: it would look like something the sweeps found, and sit in the
 * list unapplied forever.
 */
@Injectable({ providedIn: 'root' })
export class ManualJobService {
  private readonly toast = inject(ToastService);

  async add(input: ManualJobInput): Promise<ManualJobResult> {
    const { data, error } = await supabase.rpc('add_manual_job', {
      p_company: input.company.trim(),
      p_role_title: input.roleTitle.trim(),
      p_role_track: input.roleTrack,
      p_source_site: input.sourceSite,
      p_applied_at: input.appliedAt,
      p_status: input.status,
      p_location: orUndefined(input.location),
      p_work_mode: orUndefined(input.workMode),
      p_experience_required: orUndefined(input.experienceRequired),
      p_salary_range: orUndefined(input.salaryRange),
      p_posted_at: input.postedAt ?? undefined,
      p_apply_link: orUndefined(input.applyLink),
      p_jd_responsibilities: orUndefined(input.jdResponsibilities),
      p_jd_requirements: orUndefined(input.jdRequirements),
      p_recruiter_name: orUndefined(input.recruiterName),
      p_recruiter_email: orUndefined(input.recruiterEmail),
      p_notes: orUndefined(input.notes),
    });

    if (error) {
      throw new Error(this.toast.fromError('Could not add this job', error));
    }

    const row = data?.[0];
    if (!row) {
      throw new Error(this.toast.fromError('Could not add this job', 'No row was returned'));
    }

    return {
      jobId: row.job_id,
      isDuplicate: row.is_duplicate,
      existingSource: row.existing_source,
      existingSourceSite: row.existing_source_site,
    };
  }
}
