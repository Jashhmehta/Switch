import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { GapRow } from '../../core/models/insights.model';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

@Component({
  selector: 'app-gap-report-panel',
  imports: [EmptyStateComponent],
  template: `
    <section class="card">
      <h2 class="card-title">Gap report</h2>

      @if (rows().length === 0) {
        <app-empty-state
          icon="playlist_add_check"
          message="Nothing here yet. This table is built from jd_keywords, which the sweeps have not started writing, so it stays empty until they do."
        />
      } @else {
        <p class="lede t-secondary">
          The requirements that keep coming up in job descriptions and are not yet covered, ranked
          by how often they appear.
        </p>

        <table class="data">
          <caption class="sr-only">
            Keywords blocking applications, ranked by occurrences
          </caption>
          <thead>
            <tr>
              <th scope="col">Keyword</th>
              <th scope="col">Category</th>
              <th scope="col">Occurrences</th>
              <th scope="col">Solution Engineer</th>
              <th scope="col">Business Analyst</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.keyword) {
              <tr>
                <td data-label="Keyword">{{ row.keyword }}</td>
                <td data-label="Category">{{ row.category ?? 'Not stated' }}</td>
                <td data-label="Occurrences" class="t-tabular">
                  {{ row.occurrences }}
                </td>
                <td data-label="Solution Engineer" class="t-tabular">
                  {{ row.seCount }}
                </td>
                <td data-label="Business Analyst" class="t-tabular">
                  {{ row.baCount }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>
  `,
  styleUrl: './panel-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GapReportPanelComponent {
  readonly rows = input.required<GapRow[]>();
}
