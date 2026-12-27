import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../core/auth/auth.service';
import { SwitchMarkComponent } from './switch-mark.component';
import { ThemeToggleComponent } from './theme-toggle.component';

interface NavItem {
  readonly path: string;
  readonly label: string;
}

/** Top app bar and the frame every signed in page renders inside. */
@Component({
  selector: 'app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    SwitchMarkComponent,
    ThemeToggleComponent,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly email = this.auth.email;

  protected readonly navItems: readonly NavItem[] = [
    { path: '/jobs', label: 'Jobs' },
    { path: '/applications', label: 'Applications' },
    { path: '/network', label: 'Network' },
    { path: '/naukri', label: 'Naukri' },
    // TEMP 2026-11-29: Insights hidden until the screen is rebuilt.
    // Component, service and queries are intact in features/insights/.
    // { path: '/insights', label: 'Insights' },
    { path: '/profile', label: 'Profile' },
  ];

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigate(['/login']);
  }
}
