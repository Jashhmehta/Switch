import { inject, Injectable, signal } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import {
  CONTACTED_STATUSES,
  type Contact,
  type NetworkFilters,
  type TargetCompany,
} from '../models/network.model';
import { ToastService } from './toast.service';

type CompanyRow = Database['public']['Tables']['target_companies']['Row'];
type ContactRow = Database['public']['Tables']['contacts']['Row'];

/** A text[] column that is null in the database is an empty list here. */
function list(value: string[] | null): string[] {
  return value ?? [];
}

function mapCompany(row: CompanyRow): TargetCompany {
  return {
    id: row.id,
    company: row.company,
    website: row.website,
    careersUrl: row.careers_url,
    atsPlatform: row.ats_platform,
    atsSlug: row.ats_slug,
    market: row.market,
    companyOrigin: row.company_origin,
    industry: row.industry,
    productDomain: row.product_domain,
    sizeBand: row.size_band,
    indiaLocations: list(row.india_locations),
    seFunctionName: row.se_function_name,
    seTitlesUsed: list(row.se_titles_used),
    seRoleFamilies: list(row.se_role_families),
    leaderTitle: row.leader_title,
    seTeamSizeIndia: row.se_team_size_india,
    hiringFrequency: row.hiring_frequency,
    seHiringIntensity: row.se_hiring_intensity,
    experienceRangeSeen: row.experience_range_seen,
    hiresAtEntryLevel: row.hires_at_entry_level,
    hiringChannels: list(row.hiring_channels),
    primaryChannel: row.primary_channel,
    salaryBand: row.salary_band,
    remotePolicy: row.remote_policy,
    techStack: row.tech_stack,
    evidenceUrl: row.evidence_url,
    evidenceDate: row.evidence_date,
    notes: row.notes,
    status: row.status,
    contactsSearchedAt: row.contacts_searched_at,
    contactsSearchStatus: row.contacts_search_status,
    researchedOn: row.researched_on,
  };
}

function mapContact(row: ContactRow): Contact {
  return {
    id: row.id,
    companyId: row.company_id,
    company: row.company,
    fullName: row.full_name,
    roleTitle: row.role_title,
    contactType: row.contact_type,
    linkedinUrl: row.linkedin_url,
    location: row.location,
    email: row.email,
    emailVerified: row.email_verified,
    mutualConnections: row.mutual_connections,
    outreachStatus: row.outreach_status,
    outreachChannel: row.outreach_channel,
    firstContactedAt: row.first_contacted_at,
    lastContactedAt: row.last_contacted_at,
    repliedAt: row.replied_at,
    notes: row.notes,
  };
}

/** The header strip's numbers, and the location options, from one request. */
export interface NetworkSummary {
  total: number;
  india: number;
  uae: number;
  tier1: number;
  tier2: number;
  tier3: number;
  unrated: number;
  searchPending: number;
  contacts: number;
  locations: string[];
}

interface SummaryRow {
  market: string;
  se_hiring_intensity: number | null;
  contacts_search_status: string | null;
  india_locations: string[] | null;
}

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly toast = inject(ToastService);

  /** Bumped by every write, so an open list refetches. */
  private readonly changes = signal(0);
  readonly version = this.changes.asReadonly();

  private changed(): void {
    this.changes.update((n) => n + 1);
  }

  /**
   * Everything the filter bar can express server side.
   *
   * The free-text search is deliberately NOT here. It has to cover
   * se_titles_used, which is text[], and PostgREST cannot run ilike against
   * an array. With 164 rows the honest answer is to filter the loaded rows
   * in one place rather than to search four columns on the server and the
   * fifth somewhere else, so listCompanies finishes the job in TypeScript.
   */
  async listCompanies(filters: NetworkFilters): Promise<TargetCompany[]> {
    let query = supabase.from('target_companies').select('*');

    if (filters.market !== 'all') {
      query = query.eq('market', filters.market);
    }
    if (filters.intensity === 'unrated') {
      // Its own value, not a low score: these rows were never assessed.
      query = query.is('se_hiring_intensity', null);
    } else if (filters.intensity !== 'all') {
      query = query.eq('se_hiring_intensity', Number(filters.intensity));
    }
    if (filters.origin !== 'all') {
      query = query.eq('company_origin', filters.origin);
    }
    if (filters.frequency !== 'all') {
      query = query.eq('hiring_frequency', filters.frequency);
    }
    if (filters.channel !== 'all') {
      query = query.eq('primary_channel', filters.channel);
    }
    if (filters.remote !== 'all') {
      query = query.eq('remote_policy', filters.remote);
    }
    if (filters.entryLevel !== 'all') {
      query = query.eq('hires_at_entry_level', filters.entryLevel);
    }
    // Array columns match on containment, never on equality.
    if (filters.roleFamily !== 'all') {
      query = query.contains('se_role_families', [filters.roleFamily]);
    }
    if (filters.location !== 'all') {
      query = query.contains('india_locations', [filters.location]);
    }
    if (filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    if (filters.searchStatus !== 'all') {
      query = query.eq('contacts_search_status', filters.searchStatus);
    }

    // Tier 1 hires most, so ascending. Nulls last: unassessed is not worst.
    const { data, error } = await query
      .order('se_hiring_intensity', { ascending: true, nullsFirst: false })
      .order('company', { ascending: true })
      .returns<CompanyRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load target companies', error));
    }

    const rows = (data ?? []).map(mapCompany);
    return searchCompanies(rows, filters.search);
  }

  async getCompany(id: string): Promise<TargetCompany | null> {
    const { data, error } = await supabase
      .from('target_companies')
      .select('*')
      .eq('id', id)
      .maybeSingle<CompanyRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the company', error));
    }
    return data ? mapCompany(data) : null;
  }

  /**
   * How many contacts each company has, as one request rather than one per
   * row. PostgREST cannot GROUP BY, so the ids come back and are tallied
   * here; the table is empty today and is expected to stay small.
   */
  async contactCounts(): Promise<Map<string, number>> {
    const { data, error } = await supabase
      .from('contacts')
      .select('company_id')
      .returns<{ company_id: string | null }[]>();

    if (error) {
      // A missing count must not cost the user the list itself.
      this.toast.fromError('Could not count contacts', error);
      return new Map();
    }

    const counts = new Map<string, number>();
    for (const row of data ?? []) {
      if (row.company_id === null) {
        continue;
      }
      counts.set(row.company_id, (counts.get(row.company_id) ?? 0) + 1);
    }
    return counts;
  }

  async contactsFor(companyId: string): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('company_id', companyId)
      .order('contact_type', { ascending: true, nullsFirst: false })
      .order('full_name', { ascending: true })
      .returns<ContactRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load contacts', error));
    }
    return (data ?? []).map(mapContact);
  }

  /** The header strip. One request over the whole dictionary, unfiltered. */
  async summary(): Promise<NetworkSummary> {
    const [companies, contacts] = await Promise.all([
      supabase
        .from('target_companies')
        .select('market, se_hiring_intensity, contacts_search_status, india_locations')
        .returns<SummaryRow[]>(),
      supabase.from('contacts').select('id', { count: 'exact', head: true }),
    ]);

    if (companies.error) {
      throw new Error(this.toast.fromError('Could not load the network summary', companies.error));
    }

    const rows = companies.data ?? [];
    const locations = new Set<string>();
    const summary: NetworkSummary = {
      total: rows.length,
      india: 0,
      uae: 0,
      tier1: 0,
      tier2: 0,
      tier3: 0,
      unrated: 0,
      searchPending: 0,
      contacts: contacts.count ?? 0,
      locations: [],
    };

    for (const row of rows) {
      if (row.market === 'india') summary.india += 1;
      if (row.market === 'uae') summary.uae += 1;

      switch (row.se_hiring_intensity) {
        case 1:
          summary.tier1 += 1;
          break;
        case 2:
          summary.tier2 += 1;
          break;
        case 3:
          summary.tier3 += 1;
          break;
        default:
          summary.unrated += 1;
      }

      if (row.contacts_search_status === 'pending') {
        summary.searchPending += 1;
      }
      for (const city of row.india_locations ?? []) {
        locations.add(city);
      }
    }

    summary.locations = [...locations].sort((a, b) => a.localeCompare(b));
    return summary;
  }

  async setCompanyStatus(id: string, status: string): Promise<void> {
    const { error } = await supabase.from('target_companies').update({ status }).eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not change the status', error));
    }
    this.changed();
  }

  /**
   * Moving a contact into a state that means an approach actually went out
   * stamps last_contacted_at, and first_contacted_at the first time only.
   * The states it passes through without a new message being sent leave both
   * alone.
   */
  async setOutreachStatus(contact: Contact, status: string): Promise<void> {
    const patch: Database['public']['Tables']['contacts']['Update'] = {
      outreach_status: status,
    };

    if ((CONTACTED_STATUSES as readonly string[]).includes(status)) {
      const now = new Date().toISOString();
      patch.last_contacted_at = now;
      if (contact.firstContactedAt === null) {
        patch.first_contacted_at = now;
      }
    }

    const { error } = await supabase.from('contacts').update(patch).eq('id', contact.id);
    if (error) {
      throw new Error(this.toast.fromError('Could not change the outreach status', error));
    }
    this.changed();
  }
}

/**
 * The free-text search, over the five fields the brief names. se_titles_used
 * is an array, so each entry is matched in turn.
 */
export function searchCompanies(rows: TargetCompany[], term: string): TargetCompany[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') {
    return rows;
  }
  return rows.filter((row) =>
    [row.company, row.industry, row.productDomain, row.techStack, ...row.seTitlesUsed].some(
      (field) => field !== null && field.toLowerCase().includes(needle),
    ),
  );
}
