import { Injectable, inject, signal } from '@angular/core';
import { SOUND_FEEDBACK_TOKEN } from '../../audio/ports/sound-feedback.port';
import { NOTIFICADOR_TOKEN } from '../ports/notificador.port';
import { NotificacionToastService } from './notificacion-toast.service';

const STORAGE_KEY = 'cifora_notifications_enabled';

/**
 * Centraliza el estado reactivo de notificaciones activas/silenciadas,
 * persistiendo en `localStorage` ('cifora_notifications_enabled') y disparando
 * el feedback sonoro correspondiente al activar o desactivar.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionEstadoService {
  private readonly notificador = inject(NOTIFICADOR_TOKEN, { optional: true });
  private readonly toastService = inject(NotificacionToastService);
  private readonly soundFeedback = inject(SOUND_FEEDBACK_TOKEN, { optional: true });

  readonly notificationsEnabled = signal<boolean>(this.leerEstadoInicial());

  async alternar(): Promise<boolean> {
    if (this.notificationsEnabled()) {
      this.notificationsEnabled.set(false);
      this.persistir(false);
      this.toastService.cerrar();
      this.soundFeedback?.playNotificationOff();
      return false;
    }

    const concedido = this.notificador ? await this.notificador.solicitarPermiso() : true;
    this.notificationsEnabled.set(concedido);
    this.persistir(concedido);

    if (concedido) {
      this.soundFeedback?.playNotificationOn();
      this.notificador?.notificar(
        'Notificaciones activas',
        'Recibirás confirmaciones al guardar cotizaciones y descargar PDFs.',
      );
    } else {
      this.toastService.mostrar(
        'Permiso bloqueado en el navegador',
        'Habilita las notificaciones en el candado junto a la URL para ver alertas del sistema.',
        'alerta',
      );
    }

    return concedido;
  }

  establecerParaPruebas(activo: boolean): void {
    this.notificationsEnabled.set(activo);
  }

  private leerEstadoInicial(): boolean {
    const permisoConcedido =
      typeof Notification === 'undefined' || Notification.permission === 'granted';

    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
        const guardado = localStorage.getItem(STORAGE_KEY);
        if (guardado === 'false') {
          return false;
        }
        if (guardado === 'true') {
          return permisoConcedido;
        }
      }
    } catch {
      // Ignorado si el navegador o entorno de pruebas restringe localStorage.
    }

    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }

  private persistir(valor: boolean): void {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
        localStorage.setItem(STORAGE_KEY, String(valor));
      }
    } catch {
      // Ignorado si localStorage no está disponible.
    }
  }
}
