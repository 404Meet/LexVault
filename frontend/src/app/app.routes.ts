import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'analysis/:jobId',
    loadComponent: () =>
      import('./pages/analysis/analysis.component').then(m => m.AnalysisComponent),
  },
  {
    path: 'report/:jobId',
    loadComponent: () =>
      import('./pages/report/report.component').then(m => m.ReportComponent),
  },
  { path: '**', redirectTo: '' },
];
