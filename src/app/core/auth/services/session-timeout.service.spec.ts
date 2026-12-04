import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { UsuarioPerfil } from '../models/usuario-perfil.model';
import { AuthProviderPort } from '../ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from '../tokens/auth-port.token';
import { SESSION_TIMEOUT_CONFIG, SessionTimeoutService } from './session-timeout.service';

describe('SessionTimeoutService', () => {
  let usuario$: BehaviorSubject<UsuarioPerfil | null>;
  let cerrarSesionSpy: ReturnType<typeof vi.fn<() => Promise<void>>>;
  let navigateSpy: ReturnType<typeof vi.fn<(commands: unknown[]) => Promise<boolean>>>;

  const usuarioDemo: UsuarioPerfil = {
    uid: 'uid-timeout',
    nombre: 'Usuario Demo',
    correo: 'demo@cifora.mx',
    photoUrl: null,
    proveedor: 'correo',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    usuario$ = new BehaviorSubject<UsuarioPerfil | null>(usuarioDemo);
    cerrarSesionSpy = vi.fn<() => Promise<void>>(async () => {
      usuario$.next(null);
    });
    navigateSpy = vi.fn<(commands: unknown[]) => Promise<boolean>>(async () => true);

    const stubAuth: AuthProviderPort = {
      usuarioActual$: usuario$.asObservable(),
      iniciarSesionConGoogle: async () => usuarioDemo,
      iniciarSesionConCorreo: async () => usuarioDemo,
      registrarConCorreo: async () => usuarioDemo,
      cerrarSesion: cerrarSesionSpy,
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AUTH_PORT_TOKEN, useValue: stubAuth },
        { provide: Router, useValue: { navigate: navigateSpy } },
        {
          provide: SESSION_TIMEOUT_CONFIG,
          useValue: { inactividadMs: 10_000, avisoPrevioMs: 3_000 },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debería activar el aviso previo y cerrar la sesión automáticamente al vencer el tiempo de inactividad', async () => {
    const service = TestBed.inject(SessionTimeoutService);
    TestBed.flushEffects();

    expect(service.avisoActivo()).toBe(false);

    vi.advanceTimersByTime(7_000);
    expect(service.avisoActivo()).toBe(true);
    expect(service.segundosRestantes()).toBe(3);
    expect(cerrarSesionSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(3_000);

    expect(cerrarSesionSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    expect(service.motivoCierreInactividad()).toBe(true);
    expect(service.avisoActivo()).toBe(false);
  });

  it('debería reiniciar el temporizador con actividad del usuario y permitir extender la sesión desde el aviso', async () => {
    const service = TestBed.inject(SessionTimeoutService);
    TestBed.flushEffects();

    vi.advanceTimersByTime(5_000);
    window.dispatchEvent(new Event('pointerdown'));

    // A los 5 s después del evento todavía faltan 2 s para el aviso de los 7 s.
    vi.advanceTimersByTime(5_000);
    expect(service.avisoActivo()).toBe(false);

    // Al avanzar 2 s más aparece el aviso; extenderSesion() lo cancela y reinicia el ciclo.
    vi.advanceTimersByTime(2_000);
    expect(service.avisoActivo()).toBe(true);

    service.extenderSesion();
    expect(service.avisoActivo()).toBe(false);

    vi.advanceTimersByTime(5_000);
    expect(cerrarSesionSpy).not.toHaveBeenCalled();
  });

  it('debería actualizar los minutos de inactividad configurados', () => {
    const service = TestBed.inject(SessionTimeoutService);
    TestBed.flushEffects();

    service.establecerMinutosInactividad(30);
    expect(service.minutosInactividad()).toBe(30);
  });
});
