import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import { ToastService } from './toast.service';

type CareerContextRow = Database['public']['Tables']['career_context']['Row'];

/**
 * The career context row is keyed by owner, so there is at most one and it is
 * written with an upsert rather than an insert-or-update branch.
 *
 * Nothing in the app seeds this. An empty string is a correct value.
 */
@Injectable({ providedIn: 'root' })
export class CareerContextService {
  private readonly toast = inject(ToastService);

  async get(): Promise<string> {
    const { data, error } = await supabase
      .from('career_context')
      .select('content')
      .limit(1)
      .maybeSingle<Pick<CareerContextRow, 'content'>>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the career context', error));
    }
    return data?.content ?? '';
  }

  async save(content: string): Promise<string> {
    // owner_id defaults to auth.uid(), and is the conflict target.
    const { data, error } = await supabase
      .from('career_context')
      .upsert({ content, updated_at: new Date().toISOString() }, { onConflict: 'owner_id' })
      .select('content')
      .single<Pick<CareerContextRow, 'content'>>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the career context', error));
    }
    return data.content;
  }
}
