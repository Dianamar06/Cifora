import { Routes } from '@angular/router';
import { authGuard, publicOnlyGuard } from './core/auth/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [publicOnlyGuard],
    loadComponent: () =>
      import('./core/auth/components/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'cotizador',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/cotizaciones/components/cotizador-page/cotizador-page.component').then(
        (m) => m.CotizadorPageComponent,
      ),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/perfil/components/perfil-page/perfil-page.component').then(
        (m) => m.PerfilPageComponent,
      ),
  },
  {
    path: '',
    redirectTo: 'cotizador',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'cotizador',
  },
];
