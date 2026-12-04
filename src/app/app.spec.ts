import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { App } from './app';
import { UsuarioPerfil } from './core/auth/models/usuario-perfil.model';
import { AuthProviderPort } from './core/auth/ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from './core/auth/tokens/auth-port.token';

describe('App', () => {
  let usuario$: Subject<UsuarioPerfil | null>;

  beforeEach(async () => {
    usuario$ = new Subject<UsuarioPerfil | null>();

    const stubAuthPort: AuthProviderPort = {
      usuarioActual$: usuario$.asObservable(),
      iniciarSesionConGoogle: async () => {
        throw new Error('No implementado');
      },
      iniciarSesionConCorreo: async () => {
        throw new Error('No implementado');
      },
      registrarConCorreo: async () => {
        throw new Error('No implementado');
      },
      cerrarSesion: async () => undefined,
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AUTH_PORT_TOKEN, useValue: stubAuthPort },
      ],
    }).compileComponents();
  });

  it('debería mostrar el Splash Screen hasta que Firebase Auth resuelva su estado inicial', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-splash')).toBeTruthy();

    usuario$.next(null);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('app-splash')).toBeFalsy();
  });
});
