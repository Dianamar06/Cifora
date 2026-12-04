import { isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  InjectionToken,
  PLATFORM_ID,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { NotificacionToastService } from '../../notifications/services/notificacion-toast.service';
import { AuthStateService } from './auth-state.service';

export interface SessionTimeoutConfig {
  readonly inactividadMs?: number;
  readonly avisoPrevioMs?: number;
}

export const SESSION_TIMEOUT_CONFIG = new InjectionToken<SessionTimeoutConfig>(
  'SESSION_TIMEOUT_CONFIG',
);

export const OPCIONES_INACTIVIDAD_MINUTOS = [5, 15, 30, 60] as const;

const STORAGE_TIMEOUT_MIN_KEY = 'cifora_session_timeout_min';
const STORAGE_LAST_ACTIVITY_KEY = 'cifora_last_activity_at';
const MINUTOS_DEFECTO = 15;
const AVISO_PREVIO_DEFECTO_MS = 60_000;
const THROTTLE_ACTIVIDAD_MS = 1000;

/**
 * Supervisa la inactividad del usuario autenticado (SRP) y cierra la sesión
 * automáticamente tras el tiempo configurado, mostrando un aviso previo para extenderla.
 */
@Injectable({ providedIn: 'root' })
export class SessionTimeoutService {
  private readonly authState = inject(AuthStateService);
  private readonly toastService = inject(NotificacionToastService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly config = inject(SESSION_TIMEOUT_CONFIG, { optional: true });

  readonly minutosInactividad = signal<number>(this.leerMinutosGuardados());
  readonly avisoActivo = signal<boolean>(false);
  readonly segundosRestantes = signal<number>(0);
  readonly motivoCierreInactividad = signal<boolean>(false);

  private ultimoUsoAt = Date.now();
  private ultimoReprogramadoAt = 0;
  private avisoTimer: ReturnType<typeof setTimeout> | null = null;
  private cuentaRegresivaTimer: ReturnType<typeof setInterval> | null = null;
  private listenersActivos = false;
  private cerrando = false;

  private readonly onActividadUsuario = (): void => {
    if (this.avisoActivo() || this.cerrando) {
      return;
    }

    const ahora = Date.now();
    this.ultimoUsoAt = ahora;
    this.guardarUltimaActividad(ahora);

    if (ahora - this.ultimoReprogramadoAt >= THROTTLE_ACTIVIDAD_MS) {
      this.ultimoReprogramadoAt = ahora;
      this.programarEvaluacion();
    }
  };

  private readonly onVisibilidadCambiada = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.evaluarEstadoInactividad();
    }
  };

  private readonly onStorageEvent = (event: StorageEvent): void => {
    if (event.key === STORAGE_TIMEOUT_MIN_KEY && event.newValue) {
      const parsed = Number(event.newValue);
      if (Number.isFinite(parsed) && parsed > 0) {
        this.minutosInactividad.set(parsed);
        this.programarEvaluacion();
      }
      return;
    }

    if (event.key === STORAGE_LAST_ACTIVITY_KEY && event.newValue && !this.avisoActivo()) {
      const ts = Number(event.newValue);
      if (Number.isFinite(ts) && ts > this.ultimoUsoAt) {
        this.ultimoUsoAt = ts;
        this.programarEvaluacion();
      }
    }
  };

  constructor() {
    effect(() => {
      const usuario = this.authState.usuario();
      if (usuario) {
        this.motivoCierreInactividad.set(false);
        this.iniciarMonitoreo();
      } else if (usuario === null) {
        this.detenerMonitoreo();
      }
    });

    this.destroyRef.onDestroy(() => this.detenerMonitoreo());
  }

  extenderSesion(): void {
    if (!this.authState.estaAutenticado() || this.cerrando) {
      return;
    }
    this.avisoActivo.set(false);
    this.segundosRestantes.set(0);
    this.limpiarCuentaRegresiva();

    const ahora = Date.now();
    this.ultimoUsoAt = ahora;
    this.ultimoReprogramadoAt = ahora;
    this.guardarUltimaActividad(ahora);
    this.programarEvaluacion();
  }

  establecerMinutosInactividad(minutos: number): void {
    if (!Number.isFinite(minutos) || minutos <= 0) {
      return;
    }
    this.minutosInactividad.set(minutos);
    this.guardarMinutos(minutos);

    if (this.authState.estaAutenticado() && !this.cerrando) {
      this.extenderSesion();
    }
  }

  async cerrarAhora(): Promise<void> {
    if (this.cerrando) {
      return;
    }
    this.cerrando = true;
    this.detenerMonitoreo();
    this.limpiarUltimaActividad();
    try {
      await this.authState.cerrarSesion();
      await this.router.navigate(['/login']);
    } finally {
      this.cerrando = false;
    }
  }

  limpiarMotivoCierre(): void {
    this.motivoCierreInactividad.set(false);
  }

  private iniciarMonitoreo(): void {
    if (!isPlatformBrowser(this.platformId) || typeof window === 'undefined') {
      return;
    }

    this.cerrando = false;
    this.avisoActivo.set(false);
    this.ultimoUsoAt = Date.now();
    this.ultimoReprogramadoAt = this.ultimoUsoAt;
    this.guardarUltimaActividad(this.ultimoUsoAt);

    if (!this.listenersActivos) {
      window.addEventListener('pointerdown', this.onActividadUsuario, { passive: true });
      window.addEventListener('keydown', this.onActividadUsuario, { passive: true });
      window.addEventListener('wheel', this.onActividadUsuario, { passive: true });
      window.addEventListener('touchstart', this.onActividadUsuario, { passive: true });
      window.addEventListener('scroll', this.onActividadUsuario, { passive: true });
      window.addEventListener('storage', this.onStorageEvent);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.onVisibilidadCambiada);
      }
      this.listenersActivos = true;
    }

    this.programarEvaluacion();
  }

  private detenerMonitoreo(): void {
    this.limpiarAvisoTimer();
    this.limpiarCuentaRegresiva();
    this.avisoActivo.set(false);
    this.segundosRestantes.set(0);

    if (this.listenersActivos && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.onActividadUsuario);
      window.removeEventListener('keydown', this.onActividadUsuario);
      window.removeEventListener('wheel', this.onActividadUsuario);
      window.removeEventListener('touchstart', this.onActividadUsuario);
      window.removeEventListener('scroll', this.onActividadUsuario);
      window.removeEventListener('storage', this.onStorageEvent);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.onVisibilidadCambiada);
      }
      this.listenersActivos = false;
    }
  }

  private obtenerTotalTimeoutMs(): number {
    if (this.config?.inactividadMs && this.config.inactividadMs > 0) {
      return this.config.inactividadMs;
    }
    return this.minutosInactividad() * 60_000;
  }

  private obtenerAvisoPrevioMs(totalMs: number): number {
    const solicitado =
      this.config?.avisoPrevioMs !== undefined
        ? Math.max(0, this.config.avisoPrevioMs)
        : AVISO_PREVIO_DEFECTO_MS;
    return Math.min(solicitado, Math.floor(totalMs / 2));
  }

  private programarEvaluacion(): void {
    this.limpiarAvisoTimer();

    const totalMs = this.obtenerTotalTimeoutMs();
    const avisoMs = this.obtenerAvisoPrevioMs(totalMs);
    const transcurridoMs = Date.now() - this.ultimoUsoAt;
    const restanteHastaAvisoMs = Math.max(0, totalMs - avisoMs - transcurridoMs);

    this.avisoTimer = setTimeout(() => {
      this.evaluarEstadoInactividad();
    }, restanteHastaAvisoMs);
  }

  private evaluarEstadoInactividad(): void {
    if (!this.authState.estaAutenticado() || this.cerrando) {
      return;
    }

    const totalMs = this.obtenerTotalTimeoutMs();
    const avisoMs = this.obtenerAvisoPrevioMs(totalMs);
    const transcurridoMs = Date.now() - this.ultimoUsoAt;

    if (transcurridoMs >= totalMs) {
      void this.cerrarPorInactividad();
      return;
    }

    if (avisoMs > 0 && transcurridoMs >= totalMs - avisoMs) {
      this.iniciarAviso(totalMs);
      return;
    }

    this.programarEvaluacion();
  }

  private iniciarAviso(totalMs: number): void {
    this.avisoActivo.set(true);
    this.actualizarSegundos(totalMs);

    if (this.cuentaRegresivaTimer !== null) {
      return;
    }

    const intervaloMs = Math.min(250, Math.max(25, Math.floor(totalMs / 10)));
    this.cuentaRegresivaTimer = setInterval(() => {
      if (!this.authState.estaAutenticado() || this.cerrando) {
        this.limpiarCuentaRegresiva();
        return;
      }

      const restanteMs = this.obtenerTotalTimeoutMs() - (Date.now() - this.ultimoUsoAt);
      if (restanteMs <= 0) {
        void this.cerrarPorInactividad();
        return;
      }

      this.segundosRestantes.set(Math.max(1, Math.ceil(restanteMs / 1000)));
    }, intervaloMs);
  }

  private actualizarSegundos(totalMs: number): void {
    const restanteMs = Math.max(0, totalMs - (Date.now() - this.ultimoUsoAt));
    this.segundosRestantes.set(Math.max(1, Math.ceil(restanteMs / 1000)));
  }

  private async cerrarPorInactividad(): Promise<void> {
    if (this.cerrando) {
      return;
    }
    this.cerrando = true;
    this.detenerMonitoreo();
    this.limpiarUltimaActividad();
    this.motivoCierreInactividad.set(true);

    try {
      await this.authState.cerrarSesion();
      this.toastService.mostrar(
        'Sesión cerrada por inactividad',
        'Por tu seguridad, cerramos la sesión tras un periodo sin actividad.',
        'info',
      );
      await this.router.navigate(['/login']);
    } finally {
      this.cerrando = false;
    }
  }

  private limpiarAvisoTimer(): void {
    if (this.avisoTimer !== null) {
      clearTimeout(this.avisoTimer);
      this.avisoTimer = null;
    }
  }

  private limpiarCuentaRegresiva(): void {
    if (this.cuentaRegresivaTimer !== null) {
      clearInterval(this.cuentaRegresivaTimer);
      this.cuentaRegresivaTimer = null;
    }
  }

  private leerMinutosGuardados(): number {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
        const valor = Number(localStorage.getItem(STORAGE_TIMEOUT_MIN_KEY));
        if (Number.isFinite(valor) && valor > 0) {
          return valor;
        }
      }
    } catch {
      // Ignorado si localStorage no está disponible.
    }
    return MINUTOS_DEFECTO;
  }

  private guardarMinutos(minutos: number): void {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
        localStorage.setItem(STORAGE_TIMEOUT_MIN_KEY, String(minutos));
      }
    } catch {
      // Ignorado si localStorage no está disponible.
    }
  }

  private guardarUltimaActividad(ts: number): void {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
        localStorage.setItem(STORAGE_LAST_ACTIVITY_KEY, String(ts));
      }
    } catch {
      // Ignorado si localStorage no está disponible.
    }
  }

  private limpiarUltimaActividad(): void {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
        localStorage.removeItem(STORAGE_LAST_ACTIVITY_KEY);
      }
    } catch {
      // Ignorado si localStorage no está disponible.
    }
  }
}
