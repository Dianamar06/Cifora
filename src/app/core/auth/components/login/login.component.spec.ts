import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthProviderPort } from '../../ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from '../../tokens/auth-port.token';
import { LoginComponent, contrasenasCoincidenValidator } from './login.component';

@Component({ template: '' })
class DummyCotizadorComponent {}

describe('LoginComponent', () => {
  const iniciarSesionConGoogle = vi.fn(async () => ({
    uid: 'g1',
    nombre: 'Usuario Google',
    correo: 'google@empresa.com',
    photoUrl: null,
  }));
  const iniciarSesionConCorreo = vi.fn(async () => ({
    uid: 'e1',
    nombre: 'Usuario Email',
    correo: 'email@empresa.com',
    photoUrl: null,
  }));
  const registrarConCorreo = vi.fn(async (nombre: string, correo: string) => ({
    uid: 'r1',
    nombre,
    correo,
    photoUrl: null,
  }));

  beforeEach(async () => {
    vi.clearAllMocks();

    const stubAuthPort: AuthProviderPort = {
      usuarioActual$: of(null),
      iniciarSesionConGoogle,
      iniciarSesionConCorreo,
      registrarConCorreo,
      cerrarSesion: async () => undefined,
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([{ path: 'cotizador', component: DummyCotizadorComponent }]),
        { provide: AUTH_PORT_TOKEN, useValue: stubAuthPort },
      ],
    }).compileComponents();
  });

  it('debería validar coincidencia de contraseñas en el registro', () => {
    const grupo = new FormGroup(
      {
        contrasena: new FormControl('secreto123'),
        confirmarContrasena: new FormControl('otra456'),
      },
      { validators: contrasenasCoincidenValidator },
    );

    expect(grupo.hasError('contrasenasNoCoinciden')).toBe(true);

    grupo.controls.confirmarContrasena.setValue('secreto123');
    expect(grupo.hasError('contrasenasNoCoinciden')).toBe(false);
  });

  it('debería alternar entre Iniciar Sesión y Crear Cuenta y renderizar los campos de registro', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#login-correo')).toBeTruthy();
    expect(el.querySelector('#reg-nombre')).toBeFalsy();

    const tabRegistro = Array.from(el.querySelectorAll('button[role="tab"]')).find((b) =>
      b.textContent?.includes('Crear Cuenta'),
    ) as HTMLButtonElement | undefined;
    tabRegistro?.click();
    fixture.detectChanges();

    expect(el.querySelector('#reg-nombre')).toBeTruthy();
    expect(el.querySelector('#reg-confirmar')).toBeTruthy();
  });

  it('debería invocar iniciarSesionConGoogle al hacer clic en Continuar con Google', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const botonGoogle = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Continuar con Google'),
    ) as HTMLButtonElement | undefined;

    botonGoogle?.click();
    await fixture.whenStable();

    expect(iniciarSesionConGoogle).toHaveBeenCalledTimes(1);
  });
});
