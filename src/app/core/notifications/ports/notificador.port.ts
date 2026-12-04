import { InjectionToken } from '@angular/core';

/**
 * Puerto de notificaciones desacoplado (Principios O y D - SOLID).
 */
export interface NotificadorPort {
  solicitarPermiso(): Promise<boolean>;
  notificar(titulo: string, cuerpo: string): void;
}

export const NOTIFICADOR_TOKEN = new InjectionToken<NotificadorPort>('NOTIFICADOR_TOKEN');
