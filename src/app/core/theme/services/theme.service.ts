import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';

const STORAGE_KEY = 'cotiza-tema';

/**
 * Servicio con única responsabilidad de gestionar el tema (Claro / Oscuro)
 * de forma reactiva mediante Signals y persistencia local (Principio S - SOLID).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);

  readonly modoOscuro = signal<boolean>(this.leerPreferenciaInicial());

  constructor() {
    effect(() => {
      const oscuro = this.modoOscuro();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const root = this.doc.documentElement;
      root.classList.toggle('dark', oscuro);

      try {
        localStorage.setItem(STORAGE_KEY, oscuro ? 'oscuro' : 'claro');
      } catch {
        // Ignora restricciones de almacenamiento privado
      }
    });
  }

  alternar(): void {
    this.modoOscuro.update((actual) => !actual);
  }

  establecerModoOscuro(activo: boolean): void {
    this.modoOscuro.set(activo);
  }

  private leerPreferenciaInicial(): boolean {
    if (!isPlatformBrowser(this.platformId) || typeof window === 'undefined') {
      return false;
    }

    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado === 'oscuro') {
        return true;
      }
      if (guardado === 'claro') {
        return false;
      }
    } catch {
      // Ignora restricciones de almacenamiento privado
    }

    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
}
