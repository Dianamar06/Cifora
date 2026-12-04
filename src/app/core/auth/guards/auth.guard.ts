import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { AUTH_PORT_TOKEN } from '../tokens/auth-port.token';

/**
 * Protege la ruta principal (/cotizador) verificando si existe un usuario autenticado.
 */
export const authGuard: CanActivateFn = () => {
  const authPort = inject(AUTH_PORT_TOKEN);
  const router = inject(Router);

  return authPort.usuarioActual$.pipe(
    take(1),
    map((usuario) => (usuario ? true : router.createUrlTree(['/login']))),
  );
};

/**
 * Evita que un usuario ya autenticado permanezca en /login.
 */
export const publicOnlyGuard: CanActivateFn = () => {
  const authPort = inject(AUTH_PORT_TOKEN);
  const router = inject(Router);

  return authPort.usuarioActual$.pipe(
    take(1),
    map((usuario) => (usuario ? router.createUrlTree(['/cotizador']) : true)),
  );
};
