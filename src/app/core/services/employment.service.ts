import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import {
  mapEmployment,
  orNull,
  type Employment,
  type EmploymentInput,
} from '../models/profile.model';
import { ToastService } from './toast.service';

type EmploymentRow = Database['public']['Tables']['employment']['Row'];

function payload(input: EmploymentInput) {
  return {
    company: input.company.trim(),
    title: input.title.trim(),
    employment_type: orNull(input.employmentType),
    location: orNull(input.location),
    work_mode: orNull(input.workMode),
    start_date: input.startDate,
    // The check constraint refuses a current role that also has an end date.
    end_date: input.isCurrent ? null : input.endDate,
    is_current: input.isCurrent,
    description: orNull(input.description),
    counts_toward_experience: input.countsTowardExperience,
    sort_order: input.sortOrder,
    updated_at: new Date().toISOString(),
  };
}

@Injectable({ providedIn: 'root' })
export class EmploymentService {
  private readonly toast = inject(ToastService);

  /** Newest first, with sort_order as the user's own override. */
  async list(): Promise<Employment[]> {
    const { data, error } = await supabase
      .from('employment')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('start_date', { ascending: false })
      .returns<EmploymentRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load employment', error));
    }
    return (data ?? []).map(mapEmployment);
  }

  async create(input: EmploymentInput): Promise<Employment> {
    const { data, error } = await supabase
      .from('employment')
      .insert(payload(input))
      .select('*')
      .single<EmploymentRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not add the role', error));
    }
    return mapEmployment(data);
  }

  /** One row, never the whole profile. */
  async update(id: string, input: EmploymentInput): Promise<Employment> {
    const { data, error } = await supabase
      .from('employment')
      .update(payload(input))
      .eq('id', id)
      .select('*')
      .single<EmploymentRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the role', error));
    }
    return mapEmployment(data);
  }

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('employment').delete().eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not delete the role', error));
    }
  }

  /** Writes the new sort_order for every row whose position changed. */
  async reorder(ids: readonly string[]): Promise<void> {
    const changes = ids.map((id, index) =>
      supabase
        .from('employment')
        .update({ sort_order: index, updated_at: new Date().toISOString() })
        .eq('id', id),
    );
    const results = await Promise.all(changes);
    const failure = results.find((result) => result.error);
    if (failure?.error) {
      throw new Error(this.toast.fromError('Could not save the new order', failure.error));
    }
  }
}
