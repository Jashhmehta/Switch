import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  NotConfiguredError,
  RateLimitedError,
  ResumeGenerationService,
} from '../../core/services/resume-generation.service';
import { ToastService } from '../../core/services/toast.service';
import { valueOf } from '../../shared/list-ops';
import { buildResumeDocDefinition, resumeFileName } from './resume-pdf';
import { NOT_CONFIGURED_MESSAGE, type GenerationResult } from './resume.model';

@Component({
  selector: 'app-resume-panel',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline" class="instructions">
      <mat-label>Custom instructions</mat-label>
      <textarea
        matInput
        rows="3"
        [value]="instructions()"
        [disabled]="notConfigured()"
        (input)="instructions.set(read($event))"
        placeholder="Anything specific for this one? For example: lead with the TransUnion work, keep it to one page, play down the teaching."
      ></textarea>
    </mat-form-field>

    <button
      matButton="filled"
      type="button"
      class="action"
      [disabled]="generating() || notConfigured()"
      (click)="generate()"
    >
      {{ generating() ? 'Generating…' : 'Generate resume' }}
    </button>

    @if (notConfigured()) {
      <p class="gated" role="status">{{ notConfiguredMessage }}</p>
    }

    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }

    @if (result(); as generated) {
      @if (generated.violations?.length) {
        <div class="violations" role="alert">
          <h3 class="violations-title">
            <mat-icon aria-hidden="true">report</mat-icon>
            Check this before you send it
          </h3>
          <p class="violations-note">
            The resume downloaded, but it still breaks
            {{ generated.violations!.length === 1 ? 'a rule' : 'rules' }} after a retry. Fix
            {{ generated.violations!.length === 1 ? 'this' : 'these' }} by hand.
          </p>
          <ul class="violation-list">
            @for (violation of generated.violations; track violation.message) {
              <li>
                <span class="rule-tag">Rule {{ violation.rule }}</span>
                {{ violation.message }}
              </li>
            }
          </ul>
        </div>
      }

      <div class="coverage">
        <h3 class="coverage-title">Keyword coverage</h3>

        @if (generated.coverage.matched.length > 0) {
          <p class="label">Matched</p>
          <ul class="matched">
            @for (keyword of generated.coverage.matched; track keyword) {
              <li>{{ keyword }}</li>
            }
          </ul>
        }

        @if (generated.coverage.notMatched.length > 0) {
          <p class="label">Not matched</p>
          <ul class="not-matched">
            @for (miss of generated.coverage.notMatched; track miss.keyword) {
              <li>
                <strong>{{ miss.keyword }}</strong> — {{ miss.reason }}
              </li>
            }
          </ul>
        }

        @if (generated.warnings.length > 0) {
          <p class="label">Instructions refused</p>
          <ul class="warnings">
            @for (warning of generated.warnings; track warning) {
              <li>{{ warning }}</li>
            }
          </ul>
        }
      </div>
    }
  `,
  styleUrl: './resume-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumePanelComponent {
  private readonly generation = inject(ResumeGenerationService);
  private readonly toast = inject(ToastService);

  readonly jobId = input.required<string>();
  readonly company = input.required<string>();
  readonly roleTitle = input.required<string>();

  protected readonly notConfiguredMessage = NOT_CONFIGURED_MESSAGE;
  protected readonly read = valueOf;

  protected readonly instructions = signal('');
  protected readonly generating = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<GenerationResult | null>(null);

  /**
   * Set once the function has answered 501. The button is disabled from then
   * on, but stays visible: the feature should be discoverable even before the
   * key exists.
   */
  protected readonly notConfigured = signal(false);

  protected async generate(): Promise<void> {
    if (this.generating()) return;

    this.generating.set(true);
    this.error.set(null);
    this.result.set(null);

    try {
      const generated = await this.generation.generate(this.jobId(), this.instructions());

      // Downloads immediately. Nothing is written to the database.
      const { downloadResumePdf } = await import('./resume-pdf.browser');
      await downloadResumePdf(
        buildResumeDocDefinition(generated.resume),
        resumeFileName(this.company(), this.roleTitle()),
      );

      this.result.set(generated);
      // The box does not persist between generations.
      this.instructions.set('');
      this.toast.info('Resume downloaded.');
    } catch (cause) {
      if (cause instanceof NotConfiguredError) {
        this.notConfigured.set(true);
      } else if (cause instanceof RateLimitedError) {
        // The quota resets, so the button stays enabled.
        this.error.set(cause.message);
      } else {
        this.error.set(cause instanceof Error ? cause.message : 'Could not generate the resume.');
      }
    } finally {
      this.generating.set(false);
    }
  }
}
