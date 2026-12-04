import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, map, of } from 'rxjs';
import { AuthProviderPort } from '../../../../core/auth/ports/auth-provider.port';
import { AUTH_PORT_TOKEN } from '../../../../core/auth/tokens/auth-port.token';
import {
  SOUND_FEEDBACK_TOKEN,
  SoundFeedbackPort,
} from '../../../../core/audio/ports/sound-feedback.port';
import {
  NOTIFICADOR_TOKEN,
  NotificadorPort,
} from '../../../../core/notifications/ports/notificador.port';
import { NotificacionEstadoService } from '../../../../core/notifications/services/notificacion-estado.service';
import { NotificacionToastService } from '../../../../core/notifications/services/notificacion-toast.service';
import { PwaInstallService } from '../../../../core/pwa/services/pwa-install.service';
import { CotizacionCompleta } from '../../models/cotizacion-completa.model';
import {
  COTIZACION_REPO_TOKEN,
  CotizacionRepository,
} from '../../ports/cotizacion-repository.port';
import { ExportadorDocumento } from '../../ports/exportador-documento.port';
import { CotizacionFormService } from '../../services/cotizacion-form.service';
import { EXPORTADOR_TOKEN } from '../../tokens/exportador.token';
import { CotizadorPageComponent } from './cotizador-page.component';

registerLocaleData(localeEsMx);

describe('CotizadorPageComponent', () => {
  let exportados: CotizacionCompleta[];
  let notificaciones: Array<{ titulo: string; cuerpo: string }>;
  let almacen$: BehaviorSubject<CotizacionCompleta[]>;
  let formService: CotizacionFormService;
  let pwaInstall: PwaInstallService;
  let toastService: NotificacionToastService;
  let soundCalls: Array<'on' | 'off' | 'quote'>;

  beforeEach(async () => {
    exportados = [];
    notificaciones = [];
    almacen$ = new BehaviorSubject<CotizacionCompleta[]>([]);

    const stubAuth: AuthProviderPort = {
      usuarioActual$: of({
        uid: 'uid-1',
        nombre: 'Carlos Méndez',
        correo: 'carlos@empresa.com',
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
      cerrarSesion: async () => undefined,
    };

    const stubExportador: ExportadorDocumento = {
      exportar: async (cotizacion) => {
        exportados.push(cotizacion);
      },
    };

    const stubRepositorio: CotizacionRepository = {
      guardar: async (cotizacion) => {
        const id = `doc-${almacen$.value.length + 1}`;
        almacen$.next([{ ...cotizacion, id }, ...almacen$.value]);
        return id;
      },
      obtenerPorUsuario: (userId) =>
        almacen$.pipe(map((items) => items.filter((item) => item.userId === userId))),
      moverAPapelera: async (id) => {
        almacen$.next(
          almacen$.value.map((item) =>
            item.id === id ? { ...item, eliminadaEn: '2026-12-02T14:00:00.000Z' } : item,
          ),
        );
      },
      restaurar: async (id) => {
        almacen$.next(
          almacen$.value.map((item) => (item.id === id ? { ...item, eliminadaEn: null } : item)),
        );
      },
      eliminar: async (id) => {
        almacen$.next(almacen$.value.filter((item) => item.id !== id));
      },
    };

    const stubNotificador: NotificadorPort = {
      solicitarPermiso: async () => true,
      notificar: (titulo, cuerpo) => {
        notificaciones.push({ titulo, cuerpo });
      },
    };

    soundCalls = [];
    const stubSoundFeedback: SoundFeedbackPort = {
      playNotificationOn: () => soundCalls.push('on'),
      playNotificationOff: () => soundCalls.push('off'),
      playQuoteGenerated: () => soundCalls.push('quote'),
    };

    await TestBed.configureTestingModule({
      imports: [CotizadorPageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'es-MX' },
        { provide: AUTH_PORT_TOKEN, useValue: stubAuth },
        { provide: EXPORTADOR_TOKEN, useValue: stubExportador },
        { provide: COTIZACION_REPO_TOKEN, useValue: stubRepositorio },
        { provide: NOTIFICADOR_TOKEN, useValue: stubNotificador },
        { provide: SOUND_FEEDBACK_TOKEN, useValue: stubSoundFeedback },
      ],
    }).compileComponents();

    formService = TestBed.inject(CotizacionFormService);
    pwaInstall = TestBed.inject(PwaInstallService);
    toastService = TestBed.inject(NotificacionToastService);
    TestBed.inject(NotificacionEstadoService).establecerParaPruebas(false);
    toastService.cerrar();
    formService.reiniciar();
  });

  it('debería derivar totales reactivamente sin errores NG0100 al editar conceptos y cambiar IVA', () => {
    const fixture = TestBed.createComponent(CotizadorPageComponent);
    fixture.detectChanges();

    formService.conceptosArray.at(0).setValue({
      descripcion: 'Desarrollo Angular',
      cantidad: 2,
      precioUnitario: 1000,
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('$2,000.00');
    expect(compiled.textContent).toContain('$320.00');
    expect(compiled.textContent).toContain('$2,320.00');

    const botonIvaSwitch = compiled.querySelector('button[role="switch"]') as HTMLButtonElement | null;
    botonIvaSwitch?.click();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('$0.00');
    expect(compiled.textContent).toContain('$2,000.00');
  });

  it('debería exportar la cotización a través de EXPORTADOR_TOKEN y notificar al descargar PDF', async () => {
    const fixture = TestBed.createComponent(CotizadorPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const botonCampana = el.querySelector(
      'button[aria-label*="Notificaciones"]',
    ) as HTMLButtonElement | null;
    expect(botonCampana?.textContent).toContain('Desactivadas');
    botonCampana?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(botonCampana?.textContent).toContain('Activas');

    formService.clienteGroup.setValue({
      razonSocial: 'Comercializadora Norte',
      rfc: 'CNO990101XYZ',
      correo: 'pagos@norte.mx',
      fechaEmision: '2026-12-01',
    });
    formService.conceptosArray.at(0).setValue({
      descripcion: 'Soporte mensual',
      cantidad: 1,
      precioUnitario: 5000,
    });
    fixture.detectChanges();

    const botonPdf = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Descargar Cotización en PDF'),
    );
    botonPdf?.click();
    await fixture.whenStable();

    expect(exportados.length).toBe(1);
    expect(exportados[0].totales.total).toBe(5800);
    expect(exportados[0].cliente.razonSocial).toBe('Comercializadora Norte');
    expect(notificaciones.some((n) => n.titulo === 'PDF descargado')).toBe(true);
    expect(el.textContent).not.toContain('PDF generado correctamente');
  });

  it('debería guardar, listar en tiempo real, recargar en el FormArray, eliminar y mostrar ventana emergente', async () => {
    const fixture = TestBed.createComponent(CotizadorPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const botonCampana = el.querySelector(
      'button[aria-label*="Notificaciones"]',
    ) as HTMLButtonElement | null;
    botonCampana?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    formService.clienteGroup.setValue({
      razonSocial: 'Consultora Sur SA',
      rfc: 'CSU101010ABC',
      correo: 'contacto@sur.mx',
      fechaEmision: '2026-12-01',
    });
    formService.conceptosArray.at(0).setValue({
      descripcion: 'Auditoría Cloud',
      cantidad: 2,
      precioUnitario: 2500,
    });
    formService.agregarConcepto({
      descripcion: 'Capacitación',
      cantidad: 1,
      precioUnitario: 1000,
    });
    fixture.detectChanges();

    const botonGuardar = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Guardar Cotización'),
    );
    botonGuardar?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(almacen$.value.length).toBe(1);
    expect(almacen$.value[0].userId).toBe('uid-1');
    expect(el.textContent).toContain('Consultora Sur SA');
    expect(notificaciones.some((n) => n.titulo === 'Cotización guardada')).toBe(true);

    // Al volver a presionar la campana se desactivan y no deben dispararse notificaciones
    botonCampana?.click();
    fixture.detectChanges();
    expect(botonCampana?.textContent).toContain('Desactivadas');
    expect(toastService.toastActual()).toBeNull();

    const totalNotificacionesPrevias = notificaciones.length;
    const botonPdf = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Descargar Cotización en PDF'),
    );
    botonPdf?.click();
    await fixture.whenStable();
    expect(notificaciones.length).toBe(totalNotificacionesPrevias);
    expect(toastService.toastActual()).toBeNull();

    formService.reiniciar();
    expect(formService.conceptosArray.length).toBe(1);

    const botonCargar = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Cargar / Reutilizar'),
    );
    botonCargar?.click();
    fixture.detectChanges();

    expect(formService.clienteGroup.controls.razonSocial.value).toBe('Consultora Sur SA');
    expect(formService.conceptosArray.length).toBe(2);
    expect(formService.conceptosArray.at(1).controls.descripcion.value).toBe('Capacitación');
    expect(fixture.componentInstance.cotizacionReutilizadaTrigger()).toBe(1);
    expect(el.textContent).toContain('Cotización lista para reutilizar');

    const botonEliminarHistorial = Array.from(el.querySelectorAll('button')).find((b) =>
      b.getAttribute('aria-label')?.startsWith('Eliminar cotización'),
    );
    botonEliminarHistorial?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(almacen$.value[0].eliminadaEn).toBeTruthy();
    expect(el.textContent).toContain('Aún no hay cotizaciones guardadas');
    expect(el.textContent).toContain('Papelera (1)');

    const botonRecuperar = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Recuperar',
    );
    botonRecuperar?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(almacen$.value[0].eliminadaEn).toBeNull();
    expect(el.textContent).toContain('Consultora Sur SA');
    expect(el.textContent).toContain('Papelera (0)');

    // Eliminar de nuevo, abrir Papelera y borrar definitivamente
    const botonEliminarDeNuevo = Array.from(el.querySelectorAll('button')).find((b) =>
      b.getAttribute('aria-label')?.startsWith('Eliminar cotización'),
    );
    botonEliminarDeNuevo?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const tabPapelera = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Papelera (1)'),
    );
    tabPapelera?.click();
    fixture.detectChanges();

    const botonBorrarDefinitivo = Array.from(el.querySelectorAll('button')).find((b) =>
      b.getAttribute('aria-label')?.startsWith('Eliminar definitivamente'),
    );
    botonBorrarDefinitivo?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(almacen$.value.length).toBe(0);
    expect(el.textContent).toContain('La papelera está vacía');

    // Validar secuencia estricta de audio: activar ('on'), guardar ('quote'), desactivar ('off'), PDF ('quote'); nunca al reutilizar o eliminar
    expect(soundCalls).toEqual(['on', 'quote', 'off', 'quote']);
  });

  it('debería mostrar el botón Instalar App en el header únicamente cuando canInstall() es true', () => {
    const fixture = TestBed.createComponent(CotizadorPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Instalar App');

    pwaInstall.canInstall.set(true);
    fixture.detectChanges();

    expect(el.textContent).toContain('Instalar App');
  });
});
