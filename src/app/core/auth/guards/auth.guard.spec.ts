import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { UsuarioPerfil } from '../models/usuario-perfil.model';
import { AuthProviderPort } from '../ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from '../tokens/auth-port.token';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = {} as RouterStateSnapshot;

  function configurarTest(usuario: UsuarioPerfil | null): void {
    const stubAuthPort: AuthProviderPort = {
      usuarioActual$: of(usuario),
      iniciarSesionConGoogle: async () => {
        throw new Error('No implementado en stub');
      },
      iniciarSesionConCorreo: async () => {
        throw new Error('No implementado en stub');
      },
      registrarConCorreo: async () => {
        throw new Error('No implementado en stub');
      },
      cerrarSesion: async () => undefined,
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AUTH_PORT_TOKEN, useValue: stubAuthPort },
      ],
    });
  }

  it('debería redirigir a /login cuando no hay usuario autenticado', async () => {
    configurarTest(null);
    const router = TestBed.inject(Router);
    const resultado$ = TestBed.runInInjectionContext(() =>
      authGuard(dummyRoute, dummyState),
    ) as Observable<boolean | UrlTree>;

    const resultado = await firstValueFrom(resultado$);
    expect(resultado instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/login');
  });

  it('debería permitir el acceso cuando el usuario está autenticado', async () => {
    configurarTest({
      uid: 'u1',
      nombre: 'Ana López',
      correo: 'ana@empresa.com',
      photoUrl: null,
    });
    const resultado$ = TestBed.runInInjectionContext(() =>
      authGuard(dummyRoute, dummyState),
    ) as Observable<boolean | UrlTree>;

    const resultado = await firstValueFrom(resultado$);
    expect(resultado).toBe(true);
  });
});
