import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import { mapEducation, orNull, type Education, type EducationInput } from '../models/profile.model';
import { ToastService } from './toast.service';

type EducationRow = Database['public']['Tables']['education']['Row'];

function payload(input: EducationInput) {
  return {
    institution: input.institution.trim(),
    degree: orNull(input.degree),
    field: orNull(input.field),
    start_year: input.startYear,
    end_year: input.endYear,
    grade: orNull(input.grade),
    sort_order: input.sortOrder,
  };
}

@Injectable({ providedIn: 'root' })
export class EducationService {
  private readonly toast = inject(ToastService);

  async list(): Promise<Education[]> {
    const { data, error } = await supabase
      .from('education')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('end_year', { ascending: false, nullsFirst: false })
      .returns<EducationRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load education', error));
    }
    return (data ?? []).map(mapEducation);
  }

  async create(input: EducationInput): Promise<Education> {
    const { data, error } = await supabase
      .from('education')
      .insert(payload(input))
      .select('*')
      .single<EducationRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not add the qualification', error));
    }
    return mapEducation(data);
  }

  async update(id: string, input: EducationInput): Promise<Education> {
    const { data, error } = await supabase
      .from('education')
      .update(payload(input))
      .eq('id', id)
      .select('*')
      .single<EducationRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the qualification', error));
    }
    return mapEducation(data);
  }

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('education').delete().eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not delete the qualification', error));
    }
  }
}
