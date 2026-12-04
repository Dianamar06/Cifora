import { DestroyRef, Injectable, inject, signal } from '@angular/core';

export type TipoToast = 'exito' | 'info' | 'alerta';

export interface ToastNotificacion {
  readonly id: number;
  readonly titulo: string;
  readonly cuerpo: string;
  readonly tipo: TipoToast;
}

/**
 * Servicio con única responsabilidad de gestionar la ventana emergente (toast)
 * dentro de la aplicación mediante Signals (Principio S - SOLID).
 */
@Injectable({ providedIn: 'root' })
export class NotificacionToastService {
  private readonly destroyRef = inject(DestroyRef);
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  private secuencia = 0;

  readonly toastActual = signal<ToastNotificacion | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => this.limpiarTemporizador());
  }

  mostrar(titulo: string, cuerpo: string, tipo: TipoToast = 'exito'): void {
    this.limpiarTemporizador();
    const id = ++this.secuencia;
    this.toastActual.set({ id, titulo, cuerpo, tipo });

    this.temporizador = setTimeout(() => {
      if (this.toastActual()?.id === id) {
        this.toastActual.set(null);
      }
    }, 4500);
  }

  cerrar(): void {
    this.limpiarTemporizador();
    this.toastActual.set(null);
  }

  private limpiarTemporizador(): void {
    if (this.temporizador !== null) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
  }
}
