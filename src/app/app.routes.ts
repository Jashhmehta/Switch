import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in, SWITCH',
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
        title: 'Jobs, SWITCH',
        loadComponent: () => import('./features/jobs/jobs-list.page').then((m) => m.JobsListPage),
      },
      {
        path: 'jobs/:id',
        title: 'Job, SWITCH',
        loadComponent: () => import('./features/jobs/job-detail.page').then((m) => m.JobDetailPage),
      },
      {
        path: 'applications',
        title: 'Applications, SWITCH',
        loadComponent: () =>
          import('./features/applications/applications.page').then((m) => m.ApplicationsPage),
      },
      // TEMP 2026-11-29: Insights hidden until the screen is rebuilt.
      // Component, service and queries are intact in features/insights/.
      // {
      //   path: 'insights',
      //   title: 'Insights, SWITCH',
      //   loadComponent: () =>
      //     import('./features/insights/insights.page').then((m) => m.InsightsPage),
      // },
      {
        path: 'profile',
        title: 'Profile, SWITCH',
        loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
