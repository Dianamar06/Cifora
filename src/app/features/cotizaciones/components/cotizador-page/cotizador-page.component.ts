import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import {
  badgeReutilizacionAnimation,
  pageEnterAnimation,
  staggerCardsAnimation,
} from '../../../../core/animations/cotizador.animations';
import { AuthHeaderComponent } from '../../../../core/auth/components/header/auth-header.component';
import { AuthStateService } from '../../../../core/auth/services/auth-state.service';
import { SOUND_FEEDBACK_TOKEN } from '../../../../core/audio/ports/sound-feedback.port';
import { NOTIFICADOR_TOKEN } from '../../../../core/notifications/ports/notificador.port';
import { NotificacionEstadoService } from '../../../../core/notifications/services/notificacion-estado.service';
import { NotificacionToastService } from '../../../../core/notifications/services/notificacion-toast.service';
import { PwaInstallService } from '../../../../core/pwa/services/pwa-install.service';
import { ThemeService } from '../../../../core/theme/services/theme.service';
import { UsuarioDocumento } from '../../../../core/user/models/usuario-documento.model';
import { USUARIO_REPO_TOKEN } from '../../../../core/user/ports/usuario-repository.port';
import { CotizacionCompleta } from '../../models/cotizacion-completa.model';
import { DesgloseTotales, TasaIva } from '../../models/desglose-totales.model';
import { COTIZACION_REPO_TOKEN } from '../../ports/cotizacion-repository.port';
import { CalculadoraFiscalService } from '../../services/calculadora-fiscal.service';
import { CotizacionFormService } from '../../services/cotizacion-form.service';
import { EXPORTADOR_TOKEN } from '../../tokens/exportador.token';
import { ClienteFormComponent } from '../cliente-form/cliente-form.component';
import { ConceptosTableComponent } from '../conceptos-table/conceptos-table.component';
import { HistorialCotizacionesComponent } from '../historial-cotizaciones/historial-cotizaciones.component';
import { ResumenTotalesComponent } from '../resumen-totales/resumen-totales.component';

interface HistorialEstado {
  readonly items: readonly CotizacionCompleta[];
  readonly error: string | null;
}

@Component({
  selector: 'app-cotizador-page',
  imports: [
    ReactiveFormsModule,
    AuthHeaderComponent,
    ClienteFormComponent,
    ConceptosTableComponent,
    ResumenTotalesComponent,
    HistorialCotizacionesComponent,
  ],
  templateUrl: './cotizador-page.component.html',
  animations: [pageEnterAnimation, staggerCardsAnimation, badgeReutilizacionAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CotizadorPageComponent {
  protected readonly authState = inject(AuthStateService);
  protected readonly pwaInstall = inject(PwaInstallService);
  protected readonly themeService = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly formService = inject(CotizacionFormService);
  private readonly calculadoraFiscal = inject(CalculadoraFiscalService);
  private readonly exportador = inject(EXPORTADOR_TOKEN);
  private readonly repositorio = inject(COTIZACION_REPO_TOKEN);
  private readonly usuarioRepo = inject(USUARIO_REPO_TOKEN, { optional: true });
  private readonly notificador = inject(NOTIFICADOR_TOKEN);
  private readonly notificacionEstado = inject(NotificacionEstadoService);
  private readonly toastService = inject(NotificacionToastService);
  private readonly soundFeedback = inject(SOUND_FEEDBACK_TOKEN, { optional: true });

  protected readonly cotizacionForm = this.formService.form;

  /**
   * Derivación 100% declarativa de los conceptos combinando valueChanges + startWith + toSignal().
   * Evita mutaciones manuales en suscripciones y previene por diseño errores NG0100.
   */
  private readonly conceptosValues = toSignal(
    this.formService.conceptosArray.valueChanges.pipe(
      startWith(this.formService.conceptosArray.getRawValue()),
      map(() => this.formService.conceptosArray.getRawValue()),
    ),
    { initialValue: this.formService.conceptosArray.getRawValue() },
  );

  /**
   * Suscripción declarativa en tiempo real al historial del usuario mediante COTIZACION_REPO_TOKEN.
   */
  private readonly historialState = toSignal(
    toObservable(this.authState.usuario).pipe(
      switchMap((usuario) => {
        if (!usuario) {
          return of<HistorialEstado>({ items: [], error: null });
        }
        return this.repositorio.obtenerPorUsuario(usuario.uid).pipe(
          map((items): HistorialEstado => ({ items, error: null })),
          catchError((err: unknown) => {
            console.error('[Firestore historial]', err);
            return of<HistorialEstado>({
              items: [],
              error: this.formatearErrorFirestore(
                err,
                'No se pudo sincronizar el historial con Cloud Firestore.',
              ),
            });
          }),
        );
      }),
    ),
    { initialValue: { items: [], error: null } as HistorialEstado },
  );

  protected readonly tasaIva = signal<TasaIva>(0.16);
  protected readonly exportando = signal<boolean>(false);
  protected readonly guardando = signal<boolean>(false);
  protected readonly eliminandoId = signal<string | null>(null);
  protected readonly restaurandoId = signal<string | null>(null);
  protected readonly ultimaEliminada = signal<CotizacionCompleta | null>(null);
  readonly cotizacionReutilizadaTrigger = signal<number>(0);
  protected readonly badgeReutilizacionVisible = signal<boolean>(false);
  protected readonly mostrarErrores = signal<boolean>(false);
  protected readonly notificacionesActivas = this.notificacionEstado.notificationsEnabled;
  private badgeTimerId: ReturnType<typeof setTimeout> | null = null;
  protected readonly errorBanner = signal<string | null>(null);
  protected readonly folioActual = signal<string>(this.generarFolio());

  protected readonly totales = computed<DesgloseTotales>(() =>
    this.calculadoraFiscal.calcularTotales(this.conceptosValues(), this.tasaIva()),
  );

  protected readonly cantidadConceptos = computed(() => this.conceptosValues().length);
  protected readonly historialCotizaciones = computed(() =>
    this.historialState().items.filter((item) => !item.eliminadaEn),
  );
  protected readonly papeleraCotizaciones = computed(() =>
    this.historialState()
      .items.filter((item) => Boolean(item.eliminadaEn))
      .sort((a, b) => (b.eliminadaEn ?? '').localeCompare(a.eliminadaEn ?? '')),
  );
  protected readonly errorHistorial = computed(() => this.historialState().error);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.badgeTimerId) {
        clearTimeout(this.badgeTimerId);
        this.badgeTimerId = null;
      }
    });
  }

  private readonly usuarioDoc = toSignal(
    toObservable(this.authState.usuario).pipe(
      switchMap((usuario) => {
        if (!usuario || !this.usuarioRepo) {
          return of<UsuarioDocumento | null>(null);
        }
        return this.usuarioRepo
          .obtenerPorId$(usuario.uid)
          .pipe(catchError(() => of<UsuarioDocumento | null>(null)));
      }),
    ),
    { initialValue: null as UsuarioDocumento | null },
  );

  protected onAgregarConcepto(): void {
    this.formService.agregarConcepto();
  }

  protected onEliminarConcepto(indice: number): void {
    this.formService.eliminarConcepto(indice);
  }

  protected onTasaIvaChange(nuevaTasa: TasaIva): void {
    this.tasaIva.set(nuevaTasa);
  }

  protected onLimpiarCotizacion(): void {
    this.formService.reiniciar();
    this.tasaIva.set(0.16);
    this.mostrarErrores.set(false);
    this.errorBanner.set(null);
    this.folioActual.set(this.generarFolio());
  }

  protected async onGuardarCotizacion(): Promise<void> {
    const cotizacion = this.construirCotizacionSiValida();
    if (!cotizacion) {
      return;
    }

    const usuario = this.authState.usuario();
    if (!usuario) {
      this.errorBanner.set('Tu sesión expiró. Inicia sesión nuevamente para guardar cotizaciones.');
      return;
    }

    this.guardando.set(true);
    try {
      await this.repositorio.guardar({
        ...cotizacion,
        userId: usuario.uid,
        creadoEn: new Date().toISOString(),
      });
      this.soundFeedback?.playQuoteGenerated();
      this.emitirAlerta(
        'Cotización guardada',
        `${cotizacion.folio} · ${cotizacion.cliente.razonSocial}`,
      );
    } catch (err: unknown) {
      console.error('[Firestore guardar]', err);
      this.errorBanner.set(
        this.formatearErrorFirestore(
          err,
          'No fue posible guardar la cotización en Cloud Firestore.',
        ),
      );
    } finally {
      this.guardando.set(false);
    }
  }

  protected async onDescargarPdf(): Promise<void> {
    const cotizacion = this.construirCotizacionSiValida();
    if (!cotizacion) {
      return;
    }

    this.exportando.set(true);
    try {
      await this.exportador.exportar(cotizacion);
      this.soundFeedback?.playQuoteGenerated();
      this.emitirAlerta('PDF descargado', `${cotizacion.folio} · ${cotizacion.cliente.razonSocial}`);
    } catch {
      this.errorBanner.set('Ocurrió un problema al generar el archivo PDF. Inténtalo nuevamente.');
    } finally {
      this.exportando.set(false);
    }
  }

  protected onCargarCotizacion(cotizacion: CotizacionCompleta): void {
    this.formService.cargarCotizacion(cotizacion.cliente, cotizacion.conceptos);
    this.tasaIva.set(cotizacion.tasaIva);
    this.folioActual.set(cotizacion.folio);
    this.mostrarErrores.set(false);
    this.errorBanner.set(null);

    this.cotizacionReutilizadaTrigger.update((actual) => actual + 1);
    this.badgeReutilizacionVisible.set(true);

    if (this.badgeTimerId) {
      clearTimeout(this.badgeTimerId);
    }
    this.badgeTimerId = setTimeout(() => {
      this.badgeReutilizacionVisible.set(false);
      this.badgeTimerId = null;
    }, 2500);

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        // Ignorado en entornos de prueba sin scrollTo implementado.
      }
    }
  }

  protected async onEliminarCotizacionGuardada(id: string): Promise<void> {
    const objetivo = this.historialCotizaciones().find((item) => item.id === id) ?? null;
    this.eliminandoId.set(id);
    this.errorBanner.set(null);
    try {
      if (this.repositorio.moverAPapelera) {
        await this.repositorio.moverAPapelera(id);
      } else {
        await this.repositorio.eliminar(id);
      }
      if (objetivo) {
        this.ultimaEliminada.set(objetivo);
      }
    } catch (err: unknown) {
      const msg = this.formatearErrorFirestore(
        err,
        'No se pudo mover la cotización a la papelera en Cloud Firestore.',
      );
      this.errorBanner.set(msg);
      this.toastService.mostrar('Error al mover a papelera', msg, 'alerta');
    } finally {
      this.eliminandoId.set(null);
    }
  }

  protected async onRecuperarCotizacion(cotizacion: CotizacionCompleta): Promise<void> {
    const cotId = cotizacion.id;
    if (cotId) {
      this.restaurandoId.set(cotId);
    }
    this.errorBanner.set(null);
    try {
      if (cotId && this.repositorio.restaurar) {
        await this.repositorio.restaurar(cotId);
      } else {
        await this.repositorio.guardar({
          ...cotizacion,
          eliminadaEn: null,
        });
      }
      if (this.ultimaEliminada()?.id === cotizacion.id) {
        this.ultimaEliminada.set(null);
      }
      this.emitirAlerta(
        'Cotización recuperada',
        `${cotizacion.folio} · ${cotizacion.cliente.razonSocial}`,
      );
    } catch (err: unknown) {
      const msg = this.formatearErrorFirestore(
        err,
        'No se pudo recuperar la cotización en Cloud Firestore.',
      );
      this.errorBanner.set(msg);
      this.toastService.mostrar('Error al recuperar', msg, 'alerta');
    } finally {
      this.restaurandoId.set(null);
    }
  }

  protected async onEliminarDefinitivo(id: string): Promise<void> {
    this.eliminandoId.set(id);
    this.errorBanner.set(null);
    try {
      await this.repositorio.eliminar(id);
      if (this.ultimaEliminada()?.id === id) {
        this.ultimaEliminada.set(null);
      }
    } catch {
      this.errorBanner.set('No se pudo eliminar definitivamente la cotización.');
    } finally {
      this.eliminandoId.set(null);
    }
  }

  protected onDescartarReciente(): void {
    this.ultimaEliminada.set(null);
  }

  protected async onInstalarApp(): Promise<void> {
    await this.pwaInstall.promptInstall();
  }

  protected async onAlternarTema(): Promise<void> {
    this.themeService.alternar();
    const uid = this.authState.usuario()?.uid;
    if (uid && this.usuarioRepo) {
      await this.usuarioRepo
        .actualizarPerfil(uid, {
          temaPreferido: this.themeService.modoOscuro() ? 'oscuro' : 'claro',
        })
        .catch(() => undefined);
    }
  }

  protected async onActivarNotificaciones(): Promise<void> {
    await this.notificacionEstado.alternar();
  }

  private emitirAlerta(titulo: string, cuerpo: string): void {
    if (this.notificacionesActivas()) {
      this.notificador.notificar(titulo, cuerpo);
    }
  }

  protected async onCerrarSesion(): Promise<void> {
    await this.authState.cerrarSesion();
    await this.router.navigate(['/login']);
  }

  private construirCotizacionSiValida(): CotizacionCompleta | null {
    this.errorBanner.set(null);

    if (this.cotizacionForm.invalid) {
      this.cotizacionForm.markAllAsTouched();
      this.mostrarErrores.set(true);
      this.errorBanner.set(
        'Completa los campos obligatorios del cliente y de los conceptos antes de continuar.',
      );
      return null;
    }

    const usuario = this.authState.usuario();
    const negocio = this.usuarioDoc()?.negocio;
    return {
      folio: this.folioActual(),
      cliente: this.formService.obtenerClienteInfo(),
      conceptos: this.formService.obtenerConceptos(),
      tasaIva: this.tasaIva(),
      totales: this.totales(),
      emitidoPor: usuario ?? undefined,
      ...(negocio?.nombreComercial ? { negocioEmisor: negocio } : {}),
    };
  }

  private formatearErrorFirestore(error: unknown, prefijo: string): string {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = String((error as { code: unknown }).code);
      switch (code) {
        case 'permission-denied':
          return `${prefijo} (permission-denied): Verifica que las reglas de Firestore permitan leer/escribir documentos donde userId == request.auth.uid.`;
        case 'not-found':
          return `${prefijo} (not-found): La base de datos de Cloud Firestore aún no ha sido creada en Firebase Console.`;
        case 'unavailable':
          return `${prefijo} (unavailable): No hay conexión con Cloud Firestore o la base de datos aún se está aprovisionando.`;
        case 'failed-precondition':
          return `${prefijo} (failed-precondition): Falta un índice o precondición en Firestore.`;
        default:
          return `${prefijo} (${code}).`;
      }
    }
    const detalle = error instanceof Error ? error.message : 'Error desconocido';
    return `${prefijo} (${detalle}).`;
  }

  private generarFolio(): string {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    const sufijo =
      String(ahora.getHours()).padStart(2, '0') + String(ahora.getMinutes()).padStart(2, '0');
    return `COT-${anio}${mes}${dia}-${sufijo}`;
  }
}
