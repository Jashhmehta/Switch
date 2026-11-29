import { Injectable, signal } from '@angular/core';
import type { ExperienceSpan } from './experience.util';

export interface EmploymentDraft {
  /** Null while adding a role that has no row yet. */
  id: string | null;
  span: ExperienceSpan;
}

/**
 * The role currently open in the editor, as the editor sees it right now.
 *
 * The header's experience figure is computed from the saved rows with this
 * draft laid over the top, so editing a date moves the figure immediately,
 * before the save lands. Cleared when the dialog closes.
 */
@Injectable({ providedIn: 'root' })
export class EmploymentDraftStore {
  readonly draft = signal<EmploymentDraft | null>(null);

  set(draft: EmploymentDraft): void {
    this.draft.set(draft);
  }

  clear(): void {
    this.draft.set(null);
  }
}
