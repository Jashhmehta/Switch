import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  emptyProfile,
  type Certification,
  type Education,
  type Employment,
  type Profile,
  type Skill,
} from '../../core/models/profile.model';
import { CareerContextService } from '../../core/services/career-context.service';
import { CertificationsService } from '../../core/services/certifications.service';
import { EducationService } from '../../core/services/education.service';
import { EmploymentService } from '../../core/services/employment.service';
import { ProfileService } from '../../core/services/profile.service';
import { SkillsService } from '../../core/services/skills.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDate } from '../../core/utils/date.util';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { AvailabilitySectionComponent } from './availability-section.component';
import { CareerContextSectionComponent } from './career-context-section.component';
import { CertificationsSectionComponent } from './certifications-section.component';
import { EducationSectionComponent } from './education-section.component';
import { EmploymentDraftStore } from './employment-draft.store';
import { ExperienceSectionComponent } from './experience-section.component';
import { calculateExperience, formatExperience, type ExperienceSpan } from './experience.util';
import { PersonalDetailsSectionComponent } from './personal-details-section.component';
import { ProfileSectionComponent } from './profile-section.component';
import { SkillsSectionComponent } from './skills-section.component';

@Component({
  selector: 'app-profile-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    SkeletonComponent,
    ProfileSectionComponent,
    PersonalDetailsSectionComponent,
    AvailabilitySectionComponent,
    ExperienceSectionComponent,
    EducationSectionComponent,
    SkillsSectionComponent,
    CertificationsSectionComponent,
    CareerContextSectionComponent,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  private readonly profileService = inject(ProfileService);
  private readonly employmentService = inject(EmploymentService);
  private readonly educationService = inject(EducationService);
  private readonly skillsService = inject(SkillsService);
  private readonly certificationsService = inject(CertificationsService);
  private readonly careerContextService = inject(CareerContextService);
  private readonly drafts = inject(EmploymentDraftStore);
  private readonly toast = inject(ToastService);

  protected readonly profile = signal<Profile>(emptyProfile());
  protected readonly employment = signal<readonly Employment[]>([]);
  protected readonly education = signal<readonly Education[]>([]);
  protected readonly skills = signal<readonly Skill[]>([]);
  protected readonly certifications = signal<readonly Certification[]>([]);
  protected readonly careerContext = signal('');

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly savingProfile = signal(false);
  protected readonly savingCareerContext = signal(false);

  /** Last saved state, for working out which sections are dirty. */
  private readonly savedProfile = signal('');
  private readonly savedCareerContext = signal('');

  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      this.reloadToken();
      void this.load();
    });
  }

  // ----------------------------------------------------------------- header

  /**
   * The spans the header counts: the saved rows, with the role currently open
   * in the editor laid over the top. That is what makes the figure move as a
   * date is edited, before the save lands.
   */
  private readonly spans = computed<ExperienceSpan[]>(() => {
    const draft = this.drafts.draft();
    const spans = this.employment().map((row) => ({
      id: row.id,
      startDate: row.startDate,
      endDate: row.endDate,
      isCurrent: row.isCurrent,
      countsTowardExperience: row.countsTowardExperience,
    }));

    if (!draft) {
      return spans.map(({ id: _id, ...span }) => span);
    }

    const replaced = draft.id !== null && spans.some((span) => span.id === draft.id);
    const merged = replaced
      ? spans.map((span) => (span.id === draft.id ? { id: span.id, ...draft.span } : span))
      : [...spans, { id: draft.id ?? 'draft', ...draft.span }];

    return merged.map(({ id: _id, ...span }) => span);
  });

  protected readonly experience = computed(() =>
    formatExperience(calculateExperience(this.spans())),
  );

  protected readonly currentRole = computed(() => {
    const current = this.employment().find((row) => row.isCurrent);
    if (current) return `${current.title}, ${current.company}`;
    const latest = this.employment()[0];
    return latest ? `${latest.title}, ${latest.company}` : '';
  });

  protected readonly headerName = computed(() => this.profile().fullName || 'Your profile');

  protected readonly headerFacts = computed(() => {
    const profile = this.profile();
    const experience = this.experience();
    return [
      profile.location,
      experience === '0m' ? '' : `${experience} experience`,
      profile.noticePeriod ? `${profile.noticePeriod} notice` : '',
    ].filter(Boolean);
  });

  protected readonly lastUpdated = computed(() => {
    const updatedAt = this.profile().updatedAt;
    return updatedAt ? `Last updated ${formatDate(updatedAt.slice(0, 10))}` : '';
  });

  /** A forgotten checkbox is far more likely than two genuine current roles. */
  protected readonly multipleCurrentWarning = computed(() => {
    const current = this.employment().filter((row) => row.isCurrent).length;
    return current > 1
      ? `${current} roles are marked as current. That is allowed, but check it is not a forgotten checkbox.`
      : null;
  });

  // ------------------------------------------------------------------ state

  protected readonly profileDirty = computed(
    () => JSON.stringify(this.profile()) !== this.savedProfile(),
  );

  protected readonly careerContextDirty = computed(
    () => this.careerContext() !== this.savedCareerContext(),
  );

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [profile, employment, education, skills, certifications, careerContext] =
        await Promise.all([
          this.profileService.get(),
          this.employmentService.list(),
          this.educationService.list(),
          this.skillsService.list(),
          this.certificationsService.list(),
          this.careerContextService.get(),
        ]);

      this.profile.set(profile);
      this.savedProfile.set(JSON.stringify(profile));
      this.employment.set(employment);
      this.education.set(education);
      this.skills.set(skills);
      this.certifications.set(certifications);
      this.careerContext.set(careerContext);
      this.savedCareerContext.set(careerContext);
    } catch (cause) {
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load the profile. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected reload(): void {
    this.reloadToken.update((token) => token + 1);
  }

  // ----------------------------------------------------------------- saving

  protected patchProfile(change: Partial<Profile>): void {
    this.profile.update((current) => ({ ...current, ...change }));
  }

  protected async saveProfile(): Promise<void> {
    if (this.savingProfile()) return;
    this.savingProfile.set(true);
    try {
      const stored = await this.profileService.save(this.profile());
      this.profile.set(stored);
      this.savedProfile.set(JSON.stringify(stored));
      this.toast.info('Profile saved.');
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.savingProfile.set(false);
    }
  }

  protected async saveCareerContext(): Promise<void> {
    if (this.savingCareerContext()) return;
    this.savingCareerContext.set(true);
    try {
      const stored = await this.careerContextService.save(this.careerContext());
      this.careerContext.set(stored);
      this.savedCareerContext.set(stored);
      this.toast.info('Career context saved.');
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.savingCareerContext.set(false);
    }
  }
}
