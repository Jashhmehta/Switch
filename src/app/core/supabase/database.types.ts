export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          applied_at: string
          created_at: string
          id: string
          job_id: string
          last_contact_at: string | null
          mail_drafted: boolean
          next_follow_up_at: string | null
          notes: string | null
          outcome: string | null
          owner_id: string
          recruiter_email: string | null
          recruiter_name: string | null
          resume_id: string | null
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          created_at?: string
          id?: string
          job_id: string
          last_contact_at?: string | null
          mail_drafted?: boolean
          next_follow_up_at?: string | null
          notes?: string | null
          outcome?: string | null
          owner_id?: string
          recruiter_email?: string | null
          recruiter_name?: string | null
          resume_id?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Update: {
          applied_at?: string
          created_at?: string
          id?: string
          job_id?: string
          last_contact_at?: string | null
          mail_drafted?: boolean
          next_follow_up_at?: string | null
          notes?: string | null
          outcome?: string | null
          owner_id?: string
          recruiter_email?: string | null
          recruiter_name?: string | null
          resume_id?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_follow_up_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      career_context: {
        Row: {
          content: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          content?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      certifications: {
        Row: {
          created_at: string
          credential_id: string | null
          credential_url: string | null
          expires_on: string | null
          id: string
          issued_on: string | null
          issuer: string | null
          name: string
          owner_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          issuer?: string | null
          name: string
          owner_id?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          expires_on?: string | null
          id?: string
          issued_on?: string | null
          issuer?: string | null
          name?: string
          owner_id?: string
          sort_order?: number
        }
        Relationships: []
      }
      education: {
        Row: {
          created_at: string
          degree: string | null
          end_year: number | null
          field: string | null
          grade: string | null
          id: string
          institution: string
          owner_id: string
          sort_order: number
          start_year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          degree?: string | null
          end_year?: number | null
          field?: string | null
          grade?: string | null
          id?: string
          institution: string
          owner_id?: string
          sort_order?: number
          start_year?: number | null
        }
        Update: {
          created_at?: string
          degree?: string | null
          end_year?: number | null
          field?: string | null
          grade?: string | null
          id?: string
          institution?: string
          owner_id?: string
          sort_order?: number
          start_year?: number | null
        }
        Relationships: []
      }
      employment: {
        Row: {
          company: string
          counts_toward_experience: boolean
          created_at: string
          description: string | null
          employment_type: string | null
          end_date: string | null
          id: string
          is_current: boolean
          location: string | null
          owner_id: string
          sort_order: number
          start_date: string
          title: string
          updated_at: string
          work_mode: string | null
        }
        ComputedFields: never
        Insert: {
          company: string
          counts_toward_experience?: boolean
          created_at?: string
          description?: string | null
          employment_type?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          location?: string | null
          owner_id?: string
          sort_order?: number
          start_date: string
          title: string
          updated_at?: string
          work_mode?: string | null
        }
        Update: {
          company?: string
          counts_toward_experience?: boolean
          created_at?: string
          description?: string | null
          employment_type?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean
          location?: string | null
          owner_id?: string
          sort_order?: number
          start_date?: string
          title?: string
          updated_at?: string
          work_mode?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          at: string
          id: number
          job_id: string | null
          owner_id: string
          payload: Json | null
          type: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          job_id?: string | null
          owner_id?: string
          payload?: Json | null
          type: string
        }
        Update: {
          at?: string
          id?: number
          job_id?: string | null
          owner_id?: string
          payload?: Json | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_follow_up_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jd_keywords: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_gap: boolean
          is_required: boolean
          job_id: string
          keyword: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_gap?: boolean
          is_required?: boolean
          job_id: string
          keyword: string
          owner_id?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_gap?: boolean
          is_required?: boolean
          job_id?: string
          keyword?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jd_keywords_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jd_keywords_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_follow_up_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jd_keywords_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_feedback: {
        Row: {
          created_at: string
          id: string
          job_id: string
          owner_id: string
          reason_code: string
          reason_detail: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          owner_id?: string
          reason_code: string
          reason_detail?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          owner_id?: string
          reason_code?: string
          reason_detail?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_feedback_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_feedback_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_follow_up_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_feedback_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          added_by_user: boolean
          applicant_count: number | null
          apply_link: string | null
          captured_at: string
          company: string
          company_type: string | null
          confidence_score: number | null
          created_at: string
          dismissed_at: string | null
          dismissed_reason: string | null
          experience_required: string | null
          gaps: string | null
          id: string
          is_active: boolean
          jd_raw: string | null
          jd_requirements: string | null
          jd_responsibilities: string | null
          last_checked_at: string | null
          legit: Database["public"]["Enums"]["legit_status"] | null
          legit_note: string | null
          location: string | null
          owner_id: string
          posted_at: string | null
          recruiter_email: string | null
          recruiter_name: string | null
          role_title: string
          role_track: Database["public"]["Enums"]["role_track"]
          salary_range: string | null
          score_breakdown: Json | null
          source: Database["public"]["Enums"]["job_source"]
          source_site: string | null
          updated_at: string
          why_fit: string | null
          work_mode: string | null
        }
        ComputedFields: never
        Insert: {
          added_by_user?: boolean
          applicant_count?: number | null
          apply_link?: string | null
          captured_at?: string
          company: string
          company_type?: string | null
          confidence_score?: number | null
          created_at?: string
          dismissed_at?: string | null
          dismissed_reason?: string | null
          experience_required?: string | null
          gaps?: string | null
          id?: string
          is_active?: boolean
          jd_raw?: string | null
          jd_requirements?: string | null
          jd_responsibilities?: string | null
          last_checked_at?: string | null
          legit?: Database["public"]["Enums"]["legit_status"] | null
          legit_note?: string | null
          location?: string | null
          owner_id?: string
          posted_at?: string | null
          recruiter_email?: string | null
          recruiter_name?: string | null
          role_title: string
          role_track: Database["public"]["Enums"]["role_track"]
          salary_range?: string | null
          score_breakdown?: Json | null
          source: Database["public"]["Enums"]["job_source"]
          source_site?: string | null
          updated_at?: string
          why_fit?: string | null
          work_mode?: string | null
        }
        Update: {
          added_by_user?: boolean
          applicant_count?: number | null
          apply_link?: string | null
          captured_at?: string
          company?: string
          company_type?: string | null
          confidence_score?: number | null
          created_at?: string
          dismissed_at?: string | null
          dismissed_reason?: string | null
          experience_required?: string | null
          gaps?: string | null
          id?: string
          is_active?: boolean
          jd_raw?: string | null
          jd_requirements?: string | null
          jd_responsibilities?: string | null
          last_checked_at?: string | null
          legit?: Database["public"]["Enums"]["legit_status"] | null
          legit_note?: string | null
          location?: string | null
          owner_id?: string
          posted_at?: string | null
          recruiter_email?: string | null
          recruiter_name?: string | null
          role_title?: string
          role_track?: Database["public"]["Enums"]["role_track"]
          salary_range?: string | null
          score_breakdown?: Json | null
          source?: Database["public"]["Enums"]["job_source"]
          source_site?: string | null
          updated_at?: string
          why_fit?: string | null
          work_mode?: string | null
        }
        Relationships: []
      }
      naukri_applications: {
        Row: {
          applied_on: string | null
          company: string | null
          created_at: string
          id: string
          is_on_target: boolean | null
          owner_id: string
          role_title: string | null
          run_id: string
          status_text: string | null
        }
        ComputedFields: never
        Insert: {
          applied_on?: string | null
          company?: string | null
          created_at?: string
          id?: string
          is_on_target?: boolean | null
          owner_id?: string
          role_title?: string | null
          run_id: string
          status_text?: string | null
        }
        Update: {
          applied_on?: string | null
          company?: string | null
          created_at?: string
          id?: string
          is_on_target?: boolean | null
          owner_id?: string
          role_title?: string | null
          run_id?: string
          status_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "naukri_applications_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "naukri_weekly"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "naukri_applications_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "v_naukri_weekly_trend"
            referencedColumns: ["id"]
          },
        ]
      }
      naukri_invites: {
        Row: {
          category: string | null
          company: string | null
          created_at: string
          employer_type: string | null
          id: string
          is_on_target: boolean | null
          location: string | null
          owner_id: string
          received_on: string | null
          recruiter: string | null
          role_title: string | null
          run_id: string
          salary_band: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company?: string | null
          created_at?: string
          employer_type?: string | null
          id?: string
          is_on_target?: boolean | null
          location?: string | null
          owner_id?: string
          received_on?: string | null
          recruiter?: string | null
          role_title?: string | null
          run_id: string
          salary_band?: string | null
        }
        Update: {
          category?: string | null
          company?: string | null
          created_at?: string
          employer_type?: string | null
          id?: string
          is_on_target?: boolean | null
          location?: string | null
          owner_id?: string
          received_on?: string | null
          recruiter?: string | null
          role_title?: string | null
          run_id?: string
          salary_band?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "naukri_invites_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "naukri_weekly"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "naukri_invites_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "v_naukri_weekly_trend"
            referencedColumns: ["id"]
          },
        ]
      }
      naukri_keywords: {
        Row: {
          created_at: string
          hits: number | null
          id: string
          is_on_target: boolean | null
          keyword: string
          owner_id: string
          rank: number | null
          run_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hits?: number | null
          id?: string
          is_on_target?: boolean | null
          keyword: string
          owner_id?: string
          rank?: number | null
          run_id: string
        }
        Update: {
          created_at?: string
          hits?: number | null
          id?: string
          is_on_target?: boolean | null
          keyword?: string
          owner_id?: string
          rank?: number | null
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "naukri_keywords_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "naukri_weekly"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "naukri_keywords_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "v_naukri_weekly_trend"
            referencedColumns: ["id"]
          },
        ]
      }
      naukri_recommendations: {
        Row: {
          company: string | null
          created_at: string
          experience_range: string | null
          id: string
          is_on_target: boolean | null
          location: string | null
          match_pct: number | null
          off_target_class: string | null
          owner_id: string
          posting_age: string | null
          rank: number | null
          role_title: string | null
          run_id: string
          salary_range: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          experience_range?: string | null
          id?: string
          is_on_target?: boolean | null
          location?: string | null
          match_pct?: number | null
          off_target_class?: string | null
          owner_id?: string
          posting_age?: string | null
          rank?: number | null
          role_title?: string | null
          run_id: string
          salary_range?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          experience_range?: string | null
          id?: string
          is_on_target?: boolean | null
          location?: string | null
          match_pct?: number | null
          off_target_class?: string | null
          owner_id?: string
          posting_age?: string | null
          rank?: number | null
          role_title?: string | null
          run_id?: string
          salary_range?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "naukri_recommendations_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "naukri_weekly"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "naukri_recommendations_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "v_naukri_weekly_trend"
            referencedColumns: ["id"]
          },
        ]
      }
      naukri_suggestions: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          run_id: string
          suggestion: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id?: string
          run_id: string
          suggestion: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          run_id?: string
          suggestion?: string
        }
        Relationships: [
          {
            foreignKeyName: "naukri_suggestions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "naukri_weekly"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "naukri_suggestions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "v_naukri_weekly_trend"
            referencedColumns: ["id"]
          },
        ]
      }
      naukri_weekly: {
        Row: {
          appearances_30d: number | null
          appearances_7d: number | null
          appearances_90d: number | null
          appearances_period: string | null
          applications_sent: number | null
          applications_viewed: number | null
          classified_as: string | null
          completeness_pct: number | null
          created_at: string
          current_industry: string | null
          department: string | null
          expected_salary: string | null
          genuine_action_rate: number | null
          headline: string | null
          headline_chars: number | null
          id: string
          invites_on_target: number | null
          invites_received: number | null
          it_skills_count: number | null
          job_role: string | null
          key_skills: string[] | null
          key_skills_count: number | null
          notice_period: string | null
          off_target_hits: number | null
          on_target_hits: number | null
          owner_id: string
          preferred_locations: string[] | null
          profile_updated_at: string | null
          profile_views: number | null
          projects_present: boolean | null
          raw: Json | null
          recruiter_actions: number | null
          recs_on_target_pct: number | null
          responses: number | null
          resume_uploaded_at: string | null
          role_category: string | null
          search_appearances: number | null
          subscription: string | null
          subscription_expiry: string | null
          summary_chars: number | null
          top_fixes: string[] | null
          top_keywords: string[] | null
          verdict: string | null
          visibility: string | null
          week_of: string
        }
        ComputedFields: never
        Insert: {
          appearances_30d?: number | null
          appearances_7d?: number | null
          appearances_90d?: number | null
          appearances_period?: string | null
          applications_sent?: number | null
          applications_viewed?: number | null
          classified_as?: string | null
          completeness_pct?: number | null
          created_at?: string
          current_industry?: string | null
          department?: string | null
          expected_salary?: string | null
          genuine_action_rate?: number | null
          headline?: string | null
          headline_chars?: number | null
          id?: string
          invites_on_target?: number | null
          invites_received?: number | null
          it_skills_count?: number | null
          job_role?: string | null
          key_skills?: string[] | null
          key_skills_count?: number | null
          notice_period?: string | null
          off_target_hits?: number | null
          on_target_hits?: number | null
          owner_id?: string
          preferred_locations?: string[] | null
          profile_updated_at?: string | null
          profile_views?: number | null
          projects_present?: boolean | null
          raw?: Json | null
          recruiter_actions?: number | null
          recs_on_target_pct?: number | null
          responses?: number | null
          resume_uploaded_at?: string | null
          role_category?: string | null
          search_appearances?: number | null
          subscription?: string | null
          subscription_expiry?: string | null
          summary_chars?: number | null
          top_fixes?: string[] | null
          top_keywords?: string[] | null
          verdict?: string | null
          visibility?: string | null
          week_of: string
        }
        Update: {
          appearances_30d?: number | null
          appearances_7d?: number | null
          appearances_90d?: number | null
          appearances_period?: string | null
          applications_sent?: number | null
          applications_viewed?: number | null
          classified_as?: string | null
          completeness_pct?: number | null
          created_at?: string
          current_industry?: string | null
          department?: string | null
          expected_salary?: string | null
          genuine_action_rate?: number | null
          headline?: string | null
          headline_chars?: number | null
          id?: string
          invites_on_target?: number | null
          invites_received?: number | null
          it_skills_count?: number | null
          job_role?: string | null
          key_skills?: string[] | null
          key_skills_count?: number | null
          notice_period?: string | null
          off_target_hits?: number | null
          on_target_hits?: number | null
          owner_id?: string
          preferred_locations?: string[] | null
          profile_updated_at?: string | null
          profile_views?: number | null
          projects_present?: boolean | null
          raw?: Json | null
          recruiter_actions?: number | null
          recs_on_target_pct?: number | null
          responses?: number | null
          resume_uploaded_at?: string | null
          role_category?: string | null
          search_appearances?: number | null
          subscription?: string | null
          subscription_expiry?: string | null
          summary_chars?: number | null
          top_fixes?: string[] | null
          top_keywords?: string[] | null
          verdict?: string | null
          visibility?: string | null
          week_of?: string
        }
        Relationships: []
      }
      profile: {
        Row: {
          current_ctc: string | null
          email: string | null
          full_name: string | null
          github_url: string | null
          headline: string | null
          id: string
          linkedin_url: string | null
          location: string | null
          notice_period: string | null
          notice_period_days: number | null
          open_to_relocate: boolean
          owner_id: string
          phone: string | null
          preferred_locations: string[] | null
          target_ctc: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_ctc?: string | null
          email?: string | null
          full_name?: string | null
          github_url?: string | null
          headline?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notice_period?: string | null
          notice_period_days?: number | null
          open_to_relocate?: boolean
          owner_id?: string
          phone?: string | null
          preferred_locations?: string[] | null
          target_ctc?: string | null
          updated_at?: string
        }
        Update: {
          current_ctc?: string | null
          email?: string | null
          full_name?: string | null
          github_url?: string | null
          headline?: string | null
          id?: string
          linkedin_url?: string | null
          location?: string | null
          notice_period?: string | null
          notice_period_days?: number | null
          open_to_relocate?: boolean
          owner_id?: string
          phone?: string | null
          preferred_locations?: string[] | null
          target_ctc?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      resumes: {
        Row: {
          content: NonNullable<Json>
          generated_at: string
          id: string
          job_id: string | null
          keyword_coverage: Json | null
          label: string
          model: string | null
          owner_id: string
          pdf_path: string | null
          unsupported_claims: Json | null
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          generated_at?: string
          id?: string
          job_id?: string | null
          keyword_coverage?: Json | null
          label: string
          model?: string | null
          owner_id?: string
          pdf_path?: string | null
          unsupported_claims?: Json | null
        }
        Update: {
          content?: NonNullable<Json>
          generated_at?: string
          id?: string
          job_id?: string | null
          keyword_coverage?: Json | null
          label?: string
          model?: string | null
          owner_id?: string
          pdf_path?: string | null
          unsupported_claims?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "resumes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resumes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_follow_up_queue"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resumes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "v_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
          owner_id: string
          proficiency: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id?: string
          proficiency?: string | null
          sort_order?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          proficiency?: string | null
          sort_order?: number
        }
        Relationships: []
      }
    }
    Views: {
      v_dismissal_quality: {
        Row: {
          avg_confidence_score: number | null
          dismissals: number | null
          reason_code: string | null
          source: Database["public"]["Enums"]["job_source"] | null
          source_site: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_follow_up_queue: {
        Row: {
          application_id: string | null
          application_status:
            | Database["public"]["Enums"]["application_status"]
            | null
          applied_at: string | null
          apply_link: string | null
          captured_at: string | null
          company: string | null
          company_type: string | null
          confidence_score: number | null
          created_at: string | null
          days_since_applied: number | null
          days_since_posted: number | null
          experience_required: string | null
          gaps: string | null
          id: string | null
          is_active: boolean | null
          is_applied: boolean | null
          jd_raw: string | null
          jd_requirements: string | null
          jd_responsibilities: string | null
          last_checked_at: string | null
          legit: Database["public"]["Enums"]["legit_status"] | null
          legit_note: string | null
          location: string | null
          next_follow_up_at: string | null
          owner_id: string | null
          posted_at: string | null
          recruiter_email: string | null
          recruiter_name: string | null
          resume_id: string | null
          role_title: string | null
          role_track: Database["public"]["Enums"]["role_track"] | null
          salary_range: string | null
          score_breakdown: Json | null
          source: Database["public"]["Enums"]["job_source"] | null
          source_site: string | null
          updated_at: string | null
          why_fit: string | null
          work_mode: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "applications_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      v_gap_report: {
        Row: {
          ba_count: number | null
          category: string | null
          keyword: string | null
          occurrences: number | null
          se_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_jobs: {
        Row: {
          added_by_user: boolean | null
          application_id: string | null
          application_status:
            | Database["public"]["Enums"]["application_status"]
            | null
          applied_at: string | null
          apply_link: string | null
          captured_at: string | null
          company: string | null
          company_type: string | null
          confidence_score: number | null
          created_at: string | null
          days_since_posted: number | null
          dismissed_at: string | null
          dismissed_reason: string | null
          experience_required: string | null
          gaps: string | null
          id: string | null
          is_active: boolean | null
          is_applied: boolean | null
          jd_raw: string | null
          jd_requirements: string | null
          jd_responsibilities: string | null
          last_checked_at: string | null
          legit: Database["public"]["Enums"]["legit_status"] | null
          legit_note: string | null
          location: string | null
          next_follow_up_at: string | null
          owner_id: string | null
          posted_at: string | null
          recruiter_email: string | null
          recruiter_name: string | null
          resume_id: string | null
          role_title: string | null
          role_track: Database["public"]["Enums"]["role_track"] | null
          salary_range: string | null
          score_breakdown: Json | null
          source: Database["public"]["Enums"]["job_source"] | null
          source_site: string | null
          updated_at: string | null
          why_fit: string | null
          work_mode: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "applications_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      v_naukri_keyword_totals: {
        Row: {
          is_on_target: boolean | null
          keyword: string | null
          last_seen: string | null
          owner_id: string | null
          total_hits: number | null
          weeks_seen: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_naukri_keyword_trend: {
        Row: {
          hits: number | null
          is_on_target: boolean | null
          keyword: string | null
          owner_id: string | null
          rank: number | null
          week_of: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_naukri_monthly: {
        Row: {
          applications_sent: number | null
          applications_viewed: number | null
          avg_genuine_action_rate: number | null
          avg_recs_on_target_pct: number | null
          avg_search_appearances: number | null
          invites_on_target: number | null
          invites_received: number | null
          month: string | null
          on_target_keyword_pct: number | null
          owner_id: string | null
          profile_views: number | null
          recruiter_actions: number | null
          responses: number | null
          runs: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_naukri_rec_mix: {
        Row: {
          bucket: string | null
          owner_id: string | null
          recs: number | null
          week_of: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_naukri_weekly_trend: {
        Row: {
          appearances_30d: number | null
          appearances_7d: number | null
          appearances_90d: number | null
          applications_sent: number | null
          applications_viewed: number | null
          classified_as: string | null
          completeness_pct: number | null
          d_appearances: number | null
          d_completeness: number | null
          d_genuine_action_rate: number | null
          d_profile_views: number | null
          d_recruiter_actions: number | null
          d_recs_on_target_pct: number | null
          days_since_last_run: number | null
          genuine_action_rate: number | null
          id: string | null
          invites_on_target: number | null
          invites_received: number | null
          off_target_hits: number | null
          on_target_hits: number | null
          on_target_keyword_pct: number | null
          owner_id: string | null
          profile_updated_at: string | null
          profile_views: number | null
          recruiter_actions: number | null
          recs_on_target_pct: number | null
          responses: number | null
          resume_uploaded_at: string | null
          search_appearances: number | null
          verdict: string | null
          week_of: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_response_rate: {
        Row: {
          applications: number | null
          interviews: number | null
          progressed: number | null
          response_rate_pct: number | null
          role_track: Database["public"]["Enums"]["role_track"] | null
          source: Database["public"]["Enums"]["job_source"] | null
          source_site: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_manual_job: {
        Args: {
          p_applied_at: string
          p_apply_link?: string
          p_company: string
          p_experience_required?: string
          p_jd_requirements?: string
          p_jd_responsibilities?: string
          p_location?: string
          p_notes?: string
          p_posted_at?: string
          p_recruiter_email?: string
          p_recruiter_name?: string
          p_role_title: string
          p_role_track: Database["public"]["Enums"]["role_track"]
          p_salary_range?: string
          p_source_site: string
          p_status: Database["public"]["Enums"]["application_status"]
          p_work_mode?: string
        }
        Returns: {
          existing_source: string
          existing_source_site: string
          is_duplicate: boolean
          job_id: string
        }[]
      }
      dismiss_job: {
        Args: {
          p_job_id: string
          p_reason_code: string
          p_reason_detail?: string
          p_reason_label: string
        }
        Returns: string
      }
      restore_job: {
        Args: { p_feedback_id?: string; p_job_id: string }
        Returns: undefined
      }
    }
    Enums: {
      application_status:
        | "applied"
        | "screening"
        | "interview"
        | "offer"
        | "rejected"
        | "withdrawn"
      job_source: "routine" | "manual"
      legit_status: "verified" | "probably_genuine" | "unverified"
      role_track: "SE" | "BA"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      application_status: [
        "applied",
        "screening",
        "interview",
        "offer",
        "rejected",
        "withdrawn",
      ],
      job_source: ["routine", "manual"],
      legit_status: ["verified", "probably_genuine", "unverified"],
      role_track: ["SE", "BA"],
    },
  },
} as const
