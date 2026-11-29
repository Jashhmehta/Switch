import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PROFICIENCY_LEVELS, type Skill } from '../../core/models/profile.model';
import { SkillsService } from '../../core/services/skills.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { valueOf } from '../../shared/list-ops';

interface Group {
  category: string;
  skills: Skill[];
}

const UNCATEGORISED = 'Other';

@Component({
  selector: 'app-skills-section',
  imports: [
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    EmptyStateComponent,
  ],
  template: `
    <form class="add-row" (submit)="submit($event)">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="name">
        <mat-label>Skill</mat-label>
        <input matInput [value]="name()" (input)="name.set(read($event))" autocomplete="off" />
      </mat-form-field>

      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="category">
        <mat-label>Category</mat-label>
        <input
          matInput
          [value]="category()"
          (input)="category.set(read($event))"
          [attr.list]="'skill-categories'"
          autocomplete="off"
        />
      </mat-form-field>

      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="proficiency">
        <mat-label>Proficiency</mat-label>
        <mat-select [value]="proficiency()" (valueChange)="proficiency.set($event)">
          <mat-option [value]="''">Not stated</mat-option>
          @for (level of levels; track level) {
            <mat-option [value]="level">{{ level }}</mat-option>
          }
        </mat-select>
      </mat-form-field>

      <button matButton="filled" type="submit" [disabled]="adding() || name().trim().length === 0">
        Add
      </button>
    </form>

    <datalist id="skill-categories">
      @for (option of knownCategories(); track option) {
        <option [value]="option"></option>
      }
    </datalist>

    @if (rows().length === 0) {
      <app-empty-state
        icon="psychology"
        message="No skills yet. Resume generation will only use what is listed here."
      />
    } @else {
      <div class="groups">
        @for (group of groups(); track group.category) {
          <div class="group">
            <h3 class="group-name">{{ group.category }}</h3>
            <mat-chip-set>
              @for (skill of group.skills; track skill.id) {
                <mat-chip-row (removed)="remove(skill)">
                  {{ skill.name }}
                  @if (skill.proficiency) {
                    <span class="level">· {{ skill.proficiency }}</span>
                  }
                  <button matChipRemove [attr.aria-label]="'Remove ' + skill.name">
                    <mat-icon>cancel</mat-icon>
                  </button>
                </mat-chip-row>
              }
            </mat-chip-set>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .add-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-5);
    }
    .add-row .name {
      flex: 2 1 180px;
    }
    .add-row .category {
      flex: 1 1 150px;
    }
    .add-row .proficiency {
      flex: 1 1 150px;
    }
    .groups {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    .group-name {
      margin: 0 0 var(--space-2);
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .level {
      color: var(--text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkillsSectionComponent {
  private readonly skillsService = inject(SkillsService);
  private readonly toast = inject(ToastService);

  readonly rows = input.required<readonly Skill[]>();
  readonly changed = output<void>();

  protected readonly levels = PROFICIENCY_LEVELS;
  protected readonly read = valueOf;

  protected readonly name = signal('');
  protected readonly category = signal('');
  protected readonly proficiency = signal('');
  protected readonly adding = signal(false);

  protected readonly groups = computed<Group[]>(() => {
    const byCategory = new Map<string, Skill[]>();
    for (const skill of this.rows()) {
      const key = skill.category || UNCATEGORISED;
      const existing = byCategory.get(key);
      if (existing) {
        existing.push(skill);
      } else {
        byCategory.set(key, [skill]);
      }
    }
    // Uncategorised last, named groups alphabetically.
    return [...byCategory.entries()]
      .map(([category, skills]) => ({ category, skills }))
      .sort((a, b) => {
        if (a.category === UNCATEGORISED) return 1;
        if (b.category === UNCATEGORISED) return -1;
        return a.category.localeCompare(b.category);
      });
  });

  /** Offered as suggestions so categories stay consistent as they are typed. */
  protected readonly knownCategories = computed(() =>
    [
      ...new Set(
        this.rows()
          .map((skill) => skill.category)
          .filter(Boolean),
      ),
    ].sort(),
  );

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    const name = this.name().trim();
    if (name.length === 0 || this.adding()) return;

    this.adding.set(true);
    try {
      await this.skillsService.create({
        name,
        category: this.category(),
        proficiency: this.proficiency(),
        sortOrder: this.rows().length,
      });
      this.name.set('');
      // Category and proficiency are kept, since skills arrive in batches.
      this.changed.emit();
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.adding.set(false);
    }
  }

  /** A chip is one row, and removing it is a single explicit gesture. */
  protected async remove(skill: Skill): Promise<void> {
    try {
      await this.skillsService.remove(skill.id);
      this.toast.info(`${skill.name} removed.`);
      this.changed.emit();
    } catch {
      // Already surfaced through the toast.
    }
  }
}
