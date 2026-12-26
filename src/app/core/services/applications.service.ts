import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { VJobRow } from '../supabase/v-jobs.row';
import {
  FOLLOW_UP_INTERVAL_DAYS,
  type ApplicationInput,
  type ApplicationRow,
  type ApplicationStatus,
} from '../models/application.model';
import { isFoundBy, type Job, type JobSource, type RoleTrack } from '../models/job.model';
import { isoPlusDays, todayIso } from '../utils/date.util';
import { mapJob } from './jobs.service';
import { ToastService } from './toast.service';

/**
 * The applications list reads the table with the job embedded rather than
 * v_jobs, because mail_drafted is not one of the columns the view selects and
 * Phase B needs it shown read only.
 */
const APPLICATION_LIST_SELECT =
  'id, job_id, status, applied_at, next_follow_up_at, recruiter_name, ' +
  'recruiter_email, mail_drafted, ' +
  'jobs!inner(company, role_title, role_track, source, source_site, ' +
  'apply_link, listing_url, found_by)';

interface ApplicationListRow {
  id: string;
  job_id: string;
  status: ApplicationStatus;
  applied_at: string;
  next_follow_up_at: string | null;
  recruiter_name: string | null;
  recruiter_email: string | null;
  mail_drafted: boolean;
  jobs: {
    company: string;
    role_title: string;
    role_track: RoleTrack;
    source: JobSource;
    source_site: string | null;
    apply_link: string | null;
    listing_url: string | null;
    found_by: string | null;
  };
}

function mapApplicationRow(row: ApplicationListRow): ApplicationRow {
  return {
    applicationId: row.id,
    jobId: row.job_id,
    company: row.jobs.company,
    roleTitle: row.jobs.role_title,
    roleTrack: row.jobs.role_track,
    status: row.status,
    appliedAt: row.applied_at,
    nextFollowUpAt: row.next_follow_up_at,
    source: row.jobs.source,
    sourceSite: row.jobs.source_site,
    applyLink: row.jobs.apply_link,
    listingUrl: row.jobs.listing_url,
    // found_by is plain text in Postgres, so the value is checked not cast.
    foundBy: isFoundBy(row.jobs.found_by) ? row.jobs.found_by : null,
    recruiterName: row.recruiter_name,
    recruiterEmail: row.recruiter_email,
    mailDrafted: row.mail_drafted,
  };
}

@Injectable({ providedIn: 'root' })
export class ApplicationsService {
  private readonly toast = inject(ToastService);

  /**
   * Creates or updates the one application for a job. The table has a unique
   * index on job_id, so a second Mark as applied updates rather than
   * duplicating.
   */
  async upsert(jobId: string, input: ApplicationInput): Promise<void> {
    const { data, error } = await supabase
      .from('applications')
      .upsert(
        {
          job_id: jobId,
          status: input.status,
          applied_at: input.appliedAt,
          recruiter_name: input.recruiterName,
          recruiter_email: input.recruiterEmail,
          next_follow_up_at: input.nextFollowUpAt,
          notes: input.notes,
        },
        { onConflict: 'job_id' },
      )
      .select('id')
      .single<{ id: string }>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the application', error));
    }
    await this.recordStatusChange(jobId, data.id, input.status);
  }

  /** The stored application for a job, for prefilling the edit dialog. */
  async getForJob(jobId: string): Promise<ApplicationInput | null> {
    const { data, error } = await supabase
      .from('applications')
      .select('status, applied_at, recruiter_name, recruiter_email, next_follow_up_at, notes')
      .eq('job_id', jobId)
      .maybeSingle<{
        status: ApplicationStatus;
        applied_at: string;
        recruiter_name: string | null;
        recruiter_email: string | null;
        next_follow_up_at: string | null;
        notes: string | null;
      }>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the application', error));
    }
    if (!data) {
      return null;
    }
    return {
      status: data.status,
      appliedAt: data.applied_at,
      recruiterName: data.recruiter_name,
      recruiterEmail: data.recruiter_email,
      nextFollowUpAt: data.next_follow_up_at,
      notes: data.notes,
    };
  }

  async updateStatus(id: string, status: ApplicationStatus): Promise<void> {
    const { data, error } = await supabase
      .from('applications')
      .update({ status })
      .eq('id', id)
      .select('job_id')
      .single<{ job_id: string }>();

    if (error) {
      throw new Error(this.toast.fromError('Could not change the status', error));
    }
    await this.recordStatusChange(data.job_id, id, status);
  }

  /**
   * Records the contact and pushes the next chase out a week from today, which
   * is when the clock actually restarts.
   */
  async markFollowedUp(id: string): Promise<void> {
    const today = todayIso();
    const { error } = await supabase
      .from('applications')
      .update({
        last_contact_at: today,
        next_follow_up_at: isoPlusDays(today, FOLLOW_UP_INTERVAL_DAYS),
      })
      .eq('id', id);

    if (error) {
      throw new Error(this.toast.fromError('Could not record the follow up', error));
    }
  }

  /** Applied, no movement, a week gone. */
  async followUpQueue(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('v_follow_up_queue')
      .select('*')
      .order('applied_at', { ascending: true })
      .returns<VJobRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the follow up queue', error));
    }
    return (data ?? []).map((row) => mapJob(row));
  }

  async list(): Promise<ApplicationRow[]> {
    const { data, error } = await supabase
      .from('applications')
      .select(APPLICATION_LIST_SELECT)
      .order('applied_at', { ascending: false })
      .returns<ApplicationListRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load applications', error));
    }
    return (data ?? []).map(mapApplicationRow);
  }

  /**
   * The events row is an audit trail, not part of the save. A failure here is
   * surfaced but does not undo the change the user asked for.
   */
  private async recordStatusChange(
    jobId: string,
    applicationId: string,
    status: ApplicationStatus,
  ): Promise<void> {
    const { error } = await supabase.from('events').insert({
      job_id: jobId,
      type: 'application_status_changed',
      payload: { application_id: applicationId, status },
    });
    if (error) {
      this.toast.fromError('The change was saved, but not logged', error);
    }
  }
}
