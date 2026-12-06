import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in',
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/ui/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'jobs' },
      {
        path: 'jobs',
        title: 'Jobs',
        loadComponent: () => import('./features/jobs/jobs-list.page').then((m) => m.JobsListPage),
      },
      {
        path: 'jobs/:id',
        // No static title: the page sets the company name once the job has
        // loaded, so the tab reads 'MUFG · SWITCH' rather than 'Job'.
        loadComponent: () => import('./features/jobs/job-detail.page').then((m) => m.JobDetailPage),
      },
      {
        path: 'applications',
        title: 'Applications',
        loadComponent: () =>
          import('./features/applications/applications.page').then((m) => m.ApplicationsPage),
      },
      // TEMP 2026-11-29: Insights hidden until the screen is rebuilt.
      // Component, service and queries are intact in features/insights/.
      // {
      //   path: 'insights',
      //   title: 'Insights',
      //   loadComponent: () =>
      //     import('./features/insights/insights.page').then((m) => m.InsightsPage),
      // },
      {
        path: 'naukri',
        title: 'Naukri',
        loadComponent: () => import('./features/naukri/naukri.page').then((m) => m.NaukriPage),
      },
      {
        path: 'profile',
        title: 'Profile',
        loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
