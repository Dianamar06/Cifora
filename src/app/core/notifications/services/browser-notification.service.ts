import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { NotificadorPort } from '../ports/notificador.port';

/**
 * Implementación concreta de NotificadorPort usando la API Notification nativa
 * y ServiceWorkerRegistration.showNotification cuando el SW está activo (PWA instalada).
 */
@Injectable()
export class BrowserNotificationService implements NotificadorPort {
  private readonly platformId = inject(PLATFORM_ID);

  async solicitarPermiso(): Promise<boolean> {
    if (!this.soportaNotificaciones()) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const resultado = await Notification.requestPermission();
    return resultado === 'granted';
  }

  notificar(titulo: string, cuerpo: string): void {
    if (!this.soportaNotificaciones() || Notification.permission !== 'granted') {
      return;
    }

    void this.enviarNotificacion(titulo, cuerpo);
  }

  private async enviarNotificacion(titulo: string, cuerpo: string): Promise<void> {
    const opciones: NotificationOptions = {
      body: cuerpo,
      icon: 'icons/icon-192x192.png',
      badge: 'icons/icon-72x72.png',
    };

    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.showNotification(titulo, opciones);
          return;
        }
      }

      new Notification(titulo, opciones);
    } catch {
      // Silencia fallos en entornos donde Notification/SW esté restringido (ej. ng serve sin HTTPS)
    }
  }

  private soportaNotificaciones(): boolean {
    return (
      isPlatformBrowser(this.platformId) &&
      typeof window !== 'undefined' &&
      'Notification' in window
    );
  }
}
