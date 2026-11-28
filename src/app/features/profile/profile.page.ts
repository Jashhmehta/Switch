import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { HONEST_GAPS_HINT, type Profile } from '../../core/models/profile.model';
import { ProfileService } from '../../core/services/profile.service';
import { ToastService } from '../../core/services/toast.service';
import { valueOf } from '../../shared/list-ops';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { StringListEditorComponent } from '../../shared/ui/string-list-editor.component';
import { EducationEditorComponent } from './education-editor.component';
import { EmploymentEditorComponent } from './employment-editor.component';
import { FactsEditorComponent } from './facts-editor.component';
import { SkillsEditorComponent } from './skills-editor.component';

@Component({
  selector: 'app-profile-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    PageHeaderComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StringListEditorComponent,
    EducationEditorComponent,
    EmploymentEditorComponent,
    FactsEditorComponent,
    SkillsEditorComponent,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(ToastService);

  protected readonly honestGapsHint = HONEST_GAPS_HINT;
  protected readonly read = valueOf;

  protected readonly profile = signal<Profile | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  /** The last saved state, for working out whether anything has changed. */
  private readonly saved = signal<string>('');

  protected readonly dirty = computed(() => {
    const current = this.profile();
    return current !== null && JSON.stringify(current) !== this.saved();
  });

  protected readonly saveState = computed(() =>
    this.dirty() ? 'Unsaved changes' : 'All changes saved',
  );

  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      this.reloadToken();
      void this.load();
    });
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const profile = await this.profileService.get();
      this.profile.set(profile);
      this.saved.set(JSON.stringify(profile));
    } catch (cause) {
      this.profile.set(null);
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
    this.reloadToken.update((n) => n + 1);
  }

  protected readNumber(event: Event): number | null {
    const raw = valueOf(event).trim();
    if (raw.length === 0) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }

  protected patch(change: Partial<Profile>): void {
    this.profile.update((current) => (current === null ? current : { ...current, ...change }));
  }

  protected async save(): Promise<void> {
    const current = this.profile();
    if (!current || this.saving()) {
      return;
    }
    this.saving.set(true);
    try {
      const stored = await this.profileService.save(current);
      this.profile.set(stored);
      this.saved.set(JSON.stringify(stored));
      this.toast.info('Profile saved.');
    } catch {
      // The service has already surfaced the failure through the toast.
    } finally {
      this.saving.set(false);
    }
  }
}
