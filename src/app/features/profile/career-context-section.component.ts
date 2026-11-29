import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { marked } from 'marked';
import { CAREER_CONTEXT_HELPER } from '../../core/models/profile.model';
import { valueOf } from '../../shared/list-ops';

@Component({
  selector: 'app-career-context-section',
  imports: [MatButtonModule],
  template: `
    <p class="helper">{{ helper }}</p>

    <div class="split">
      <div class="pane">
        <label class="pane-label" for="career-context-input">Markdown</label>
        <textarea
          id="career-context-input"
          class="editor"
          spellcheck="true"
          [value]="content()"
          (input)="contentChange.emit(read($event))"
        ></textarea>
      </div>

      <div class="pane">
        <span class="pane-label" id="career-context-preview-label">Preview</span>
        @if (content().trim().length === 0) {
          <div class="preview empty">Nothing written yet.</div>
        } @else {
          <!-- Rendered through Angular's sanitiser, so markup in the source
               cannot introduce script. -->
          <div
            class="preview"
            aria-labelledby="career-context-preview-label"
            [innerHTML]="rendered()"
          ></div>
        }
      </div>
    </div>

    <div class="save-row">
      <button
        matButton="filled"
        type="button"
        [disabled]="!dirty() || saving()"
        (click)="save.emit()"
      >
        {{ saving() ? 'Saving…' : 'Save career context' }}
      </button>
    </div>
  `,
  styleUrl: './career-context-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerContextSectionComponent {
  readonly content = input.required<string>();
  readonly dirty = input.required<boolean>();
  readonly saving = input.required<boolean>();

  readonly contentChange = output<string>();
  readonly save = output<void>();

  protected readonly helper = CAREER_CONTEXT_HELPER;
  protected readonly read = valueOf;

  protected readonly rendered = computed(() =>
    marked.parse(this.content(), { async: false, gfm: true, breaks: false }),
  );
}
