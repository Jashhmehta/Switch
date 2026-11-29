import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import {
  mapCertification,
  orNull,
  type Certification,
  type CertificationInput,
} from '../models/profile.model';
import { ToastService } from './toast.service';

type CertificationRow = Database['public']['Tables']['certifications']['Row'];

function payload(input: CertificationInput) {
  return {
    name: input.name.trim(),
    issuer: orNull(input.issuer),
    issued_on: input.issuedOn,
    expires_on: input.expiresOn,
    credential_id: orNull(input.credentialId),
    credential_url: orNull(input.credentialUrl),
    sort_order: input.sortOrder,
  };
}

@Injectable({ providedIn: 'root' })
export class CertificationsService {
  private readonly toast = inject(ToastService);

  async list(): Promise<Certification[]> {
    const { data, error } = await supabase
      .from('certifications')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('issued_on', { ascending: false, nullsFirst: false })
      .returns<CertificationRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load certifications', error));
    }
    return (data ?? []).map(mapCertification);
  }

  async create(input: CertificationInput): Promise<Certification> {
    const { data, error } = await supabase
      .from('certifications')
      .insert(payload(input))
      .select('*')
      .single<CertificationRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not add the certification', error));
    }
    return mapCertification(data);
  }

  async update(id: string, input: CertificationInput): Promise<Certification> {
    const { data, error } = await supabase
      .from('certifications')
      .update(payload(input))
      .eq('id', id)
      .select('*')
      .single<CertificationRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not save the certification', error));
    }
    return mapCertification(data);
  }

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('certifications').delete().eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not delete the certification', error));
    }
  }
}
