import {
  DestroyRef,
  Directive,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/**
 * Habilita el gesto de deslizar horizontalmente (táctil en móvil o arrastre con mouse en navegador)
 * para disparar la eliminación del elemento anfitrión.
 */
@Directive({
  selector: '[appDeslizarEliminar]',
  host: {
    '[style.touch-action]': 'deslizarHabilitado() ? "pan-y" : null',
    '[style.transform]': 'transformCss()',
    '[style.opacity]': 'opacidadCss()',
    '[style.transition]': 'transicionCss()',
    '[class.select-none]': 'arrastrando()',
    '[attr.data-swipe-active]': 'arrastrando() ? "true" : null',
    '[attr.data-swipe-ready]': 'listoParaEliminar() ? "true" : null',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel()',
  },
})
export class DeslizarEliminarDirective {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly deslizarHabilitado = input<boolean>(true, { alias: 'appDeslizarEliminar' });
  readonly umbralPx = input<number>(96);
  readonly deslizarEliminar = output<void>();

  protected readonly arrastrando = signal(false);
  private readonly desplazamientoX = signal(0);
  private readonly saliendo = signal(false);

  protected readonly listoParaEliminar = computed(
    () => Math.abs(this.desplazamientoX()) >= this.umbralPx(),
  );

  protected readonly transformCss = computed(() => {
    const dx = this.desplazamientoX();
    if (dx === 0 && !this.arrastrando() && !this.saliendo()) {
      return null;
    }
    return `translate3d(${dx}px, 0, 0)`;
  });

  protected readonly opacidadCss = computed(() => {
    if (this.saliendo()) {
      return '0';
    }
    if (!this.arrastrando()) {
      return null;
    }
    const progreso = Math.min(1, Math.abs(this.desplazamientoX()) / 240);
    return `${Math.max(0.45, 1 - progreso * 0.55)}`;
  });

  protected readonly transicionCss = computed(() => {
    if (this.arrastrando()) {
      return 'none';
    }
    if (this.saliendo()) {
      return 'transform 160ms ease-out, opacity 160ms ease-out';
    }
    return 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
  });

  private pointerActivoId: number | null = null;
  private inicioX = 0;
  private inicioY = 0;
  private emitirTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private resetTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.limpiarTemporizadores();
    });
  }

  protected onPointerDown(event: PointerEvent): void {
    if (!this.deslizarHabilitado() || this.saliendo()) {
      return;
    }
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    const objetivo = event.target as HTMLElement | null;
    if (objetivo?.closest('button, a, select, [data-no-swipe]')) {
      return;
    }
    // Con mouse permitimos seleccionar texto dentro de inputs/textareas sin arrastrar la fila completa.
    if (event.pointerType === 'mouse' && objetivo?.closest('input, textarea')) {
      return;
    }

    this.limpiarTemporizadores();
    this.pointerActivoId = event.pointerId;
    this.inicioX = event.clientX;
    this.inicioY = event.clientY;
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.pointerActivoId !== event.pointerId || !this.deslizarHabilitado()) {
      return;
    }

    const dx = event.clientX - this.inicioX;
    const dy = event.clientY - this.inicioY;

    if (!this.arrastrando()) {
      if (Math.abs(dx) < 12) {
        return;
      }
      // Si predomina desplazamiento vertical, cedemos el scroll al navegador.
      if (Math.abs(dy) * 1.2 >= Math.abs(dx)) {
        this.pointerActivoId = null;
        return;
      }
      this.arrastrando.set(true);
      try {
        this.hostRef.nativeElement.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignorado si el entorno (p. ej. pruebas JSDOM) no soporta pointer capture.
      }
    }

    const dxLimitado = Math.max(-180, Math.min(180, dx));
    this.desplazamientoX.set(dxLimitado);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.pointerActivoId !== event.pointerId) {
      return;
    }
    this.pointerActivoId = null;

    if (!this.arrastrando()) {
      return;
    }

    const dx = this.desplazamientoX();
    this.arrastrando.set(false);

    if (Math.abs(dx) >= this.umbralPx()) {
      const direccion = dx >= 0 ? 1 : -1;
      this.saliendo.set(true);
      this.desplazamientoX.set(direccion * 240);

      this.emitirTimeoutId = setTimeout(() => {
        this.deslizarEliminar.emit();
      }, 150);

      // Si el elemento permanece montado por un error de red, lo restauramos suavemente.
      this.resetTimeoutId = setTimeout(() => {
        this.saliendo.set(false);
        this.desplazamientoX.set(0);
      }, 500);
      return;
    }

    this.desplazamientoX.set(0);
  }

  protected onPointerCancel(): void {
    this.pointerActivoId = null;
    this.arrastrando.set(false);
    if (!this.saliendo()) {
      this.desplazamientoX.set(0);
    }
  }

  private limpiarTemporizadores(): void {
    if (this.emitirTimeoutId) {
      clearTimeout(this.emitirTimeoutId);
      this.emitirTimeoutId = null;
    }
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
      this.resetTimeoutId = null;
    }
  }
}
