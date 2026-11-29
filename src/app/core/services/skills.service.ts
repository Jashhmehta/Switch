import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import { mapSkill, orNull, type Skill, type SkillInput } from '../models/profile.model';
import { ToastService } from './toast.service';

type SkillRow = Database['public']['Tables']['skills']['Row'];

/** Postgres error code for a unique index violation. */
const UNIQUE_VIOLATION = '23505';

@Injectable({ providedIn: 'root' })
export class SkillsService {
  private readonly toast = inject(ToastService);

  async list(): Promise<Skill[]> {
    const { data, error } = await supabase
      .from('skills')
      .select('*')
      .order('category', { ascending: true, nullsFirst: false })
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
      .returns<SkillRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load skills', error));
    }
    return (data ?? []).map(mapSkill);
  }

  /**
   * Skills are unique per owner on lower(name). A duplicate is a reasonable
   * thing for the user to try, so it reports as a plain message rather than as
   * a database error.
   */
  async create(input: SkillInput): Promise<Skill> {
    const { data, error } = await supabase
      .from('skills')
      .insert({
        name: input.name.trim(),
        category: orNull(input.category),
        proficiency: orNull(input.proficiency),
        sort_order: input.sortOrder,
      })
      .select('*')
      .single<SkillRow>();

    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        const message = `${input.name.trim()} is already in your skills.`;
        this.toast.error(message);
        throw new Error(message);
      }
      throw new Error(this.toast.fromError('Could not add the skill', error));
    }
    return mapSkill(data);
  }

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('skills').delete().eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not delete the skill', error));
    }
  }
}
