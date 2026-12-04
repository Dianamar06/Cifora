import { Injectable, inject } from '@angular/core';
import { NotificadorPort } from '../ports/notificador.port';
import { BrowserNotificationService } from './browser-notification.service';
import { NotificacionToastService } from './notificacion-toast.service';

/**
 * Adaptador compuesto que implementa NotificadorPort (Principios O y D - SOLID):
 * dispara tanto la notificación nativa del sistema/SW como la ventana emergente en pantalla.
 */
@Injectable()
export class CompositeNotificadorService implements NotificadorPort {
  private readonly browserNotificador = inject(BrowserNotificationService);
  private readonly toastService = inject(NotificacionToastService);

  async solicitarPermiso(): Promise<boolean> {
    return this.browserNotificador.solicitarPermiso();
  }

  notificar(titulo: string, cuerpo: string): void {
    this.toastService.mostrar(titulo, cuerpo, 'exito');
    this.browserNotificador.notificar(titulo, cuerpo);
  }
}
