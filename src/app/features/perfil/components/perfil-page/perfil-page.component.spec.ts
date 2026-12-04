import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthProviderPort } from '../../../../core/auth/ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from '../../../../core/auth/tokens/auth-port.token';
import {
  NOTIFICADOR_TOKEN,
  NotificadorPort,
} from '../../../../core/notifications/ports/notificador.port';
import { USUARIO_REPO_TOKEN, UsuarioRepository } from '../../../../core/user/ports/usuario-repository.port';
import {
  COTIZACION_REPO_TOKEN,
  CotizacionRepository,
} from '../../../cotizaciones/ports/cotizacion-repository.port';
import { PerfilPageComponent } from './perfil-page.component';

registerLocaleData(localeEsMx);

describe('PerfilPageComponent', () => {
  const actualizarPerfil = vi.fn(async () => undefined);

  beforeEach(async () => {
    vi.clearAllMocks();

    const stubAuth: AuthProviderPort = {
      usuarioActual$: of({
        uid: 'uid-diana-1',
        nombre: 'Diana',
        correo: 'diana@century21.mx',
        photoUrl: null,
      }),
      iniciarSesionConGoogle: async () => {
        throw new Error('No implementado');
      },
      iniciarSesionConCorreo: async () => {
        throw new Error('No implementado');
      },
      registrarConCorreo: async () => {
        throw new Error('No implementado');
      },
      actualizarNombre: async (nombre) => ({
        uid: 'uid-diana-1',
        nombre,
        correo: 'diana@century21.mx',
        photoUrl: null,
      }),
      cerrarSesion: async () => undefined,
    };

    const stubUsuarioRepo: UsuarioRepository = {
      asegurarUsuario: async (p) => ({
        id: p.uid,
        nombre: p.nombre,
        correo: p.correo,
        photoUrl: p.photoUrl,
        creadoEn: '2026-12-01T10:00:00.000Z',
        actualizadoEn: '2026-12-01T10:00:00.000Z',
      }),
      obtenerPorId$: (id) =>
        of({
          id,
          nombre: 'Diana',
          correo: 'diana@century21.mx',
          photoUrl: null,
          creadoEn: '2026-12-01T10:00:00.000Z',
          actualizadoEn: '2026-12-01T10:00:00.000Z',
        }),
      actualizarPerfil,
    };

    const stubCotizacionRepo: CotizacionRepository = {
      guardar: async () => 'cot-1',
      obtenerPorUsuario: () =>
        of([
          {
            id: 'cot-doc-1',
            userId: 'uid-diana-1',
            folio: 'COT-2026-01',
            cliente: {
              razonSocial: 'Estudio Norte',
              rfc: 'ENO210315KQ7',
              correo: 'hola@estudionorte.mx',
              fechaEmision: '2026-12-01',
            },
            conceptos: [{ descripcion: 'Servicio', cantidad: 1, precioUnitario: 1000 }],
            tasaIva: 0.16,
            totales: { subtotal: 1000, iva: 160, total: 1160 },
          },
        ]),
      eliminar: async () => undefined,
    };

    const stubNotificador: NotificadorPort = {
      solicitarPermiso: async () => true,
      notificar: () => undefined,
    };

    await TestBed.configureTestingModule({
      imports: [PerfilPageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'es-MX' },
        { provide: AUTH_PORT_TOKEN, useValue: stubAuth },
        { provide: USUARIO_REPO_TOKEN, useValue: stubUsuarioRepo },
        { provide: COTIZACION_REPO_TOKEN, useValue: stubCotizacionRepo },
        { provide: NOTIFICADOR_TOKEN, useValue: stubNotificador },
      ],
    }).compileComponents();
  });

  it('debería mostrar perfil sin exponer IDs de BD y mostrar resumen de cotizaciones', () => {
    const fixture = TestBed.createComponent(PerfilPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('uid-diana-1');
    expect(el.textContent).not.toContain('cot-doc-1');
    expect(el.textContent).not.toContain('Cotizaciones en BD');
    expect(el.textContent).not.toContain('Novedades de Cifora');
    expect(el.textContent).toContain('diana@century21.mx');
    expect(el.textContent).toContain('1 cotización guardada');
    expect(el.textContent).toContain('Datos de tu negocio');
    expect(el.textContent).toContain('$1,160.00');
  });

  it('debería cambiar a modo oscuro y persistir temaPreferido en UsuarioRepository', async () => {
    const fixture = TestBed.createComponent(PerfilPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const switchOscuro = el.querySelector(
      'button[aria-label="Cambiar a Modo Oscuro"]',
    ) as HTMLButtonElement | null;
    switchOscuro?.click();
    await fixture.whenStable();

    expect(actualizarPerfil).toHaveBeenCalledWith('uid-diana-1', { temaPreferido: 'oscuro' });
  });
});
