import { AnimationEvent } from '@angular/animations';
import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  reutilizarTarjetaAnimation,
  tirarCotizacionAnimation,
} from '../../../../core/animations/cotizador.animations';
import { DeslizarEliminarDirective } from '../../../../shared/directives/deslizar-eliminar.directive';
import { CotizacionCompleta } from '../../models/cotizacion-completa.model';

@Component({
  selector: 'app-historial-cotizaciones',
  imports: [CurrencyPipe, DatePipe, DeslizarEliminarDirective],
  templateUrl: './historial-cotizaciones.component.html',
  animations: [tirarCotizacionAnimation, reutilizarTarjetaAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistorialCotizacionesComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly cotizaciones = input.required<readonly CotizacionCompleta[]>();
  readonly papelera = input<readonly CotizacionCompleta[]>([]);
  readonly ultimaEliminada = input<CotizacionCompleta | null>(null);
  readonly eliminandoId = input<string | null>(null);
  readonly restaurandoId = input<string | null>(null);
  readonly errorHistorial = input<string | null>(null);

  readonly cargarCotizacion = output<CotizacionCompleta>();
  readonly eliminarCotizacion = output<string>();
  readonly restaurarCotizacion = output<CotizacionCompleta>();
  readonly eliminarDefinitivo = output<string>();
  readonly descartarReciente = output<void>();

  protected readonly vistaActual = signal<'activas' | 'papelera'>('activas');
  protected readonly tirandoIds = signal<ReadonlySet<string>>(new Set());
  protected readonly reutilizandoIds = signal<ReadonlySet<string>>(new Set());

  private prevEliminandoId: string | null = null;
  private readonly reutilizarTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    effect(() => {
      const actual = this.eliminandoId();
      if (this.prevEliminandoId && actual === null) {
        this.quitarTirando(this.prevEliminandoId);
      }
      this.prevEliminandoId = actual;
    });

    this.destroyRef.onDestroy(() => {
      this.reutilizarTimers.forEach((timer) => clearTimeout(timer));
      this.reutilizarTimers.clear();
    });
  }

  protected seleccionarVista(vista: 'activas' | 'papelera'): void {
    this.vistaActual.set(vista);
  }

  protected estadoTirar(cotId: string | undefined): 'idle' | 'tirando' {
    return cotId && this.tirandoIds().has(cotId) ? 'tirando' : 'idle';
  }

  protected estadoReutilizar(cot: CotizacionCompleta): 'idle' | 'reutilizando' {
    const clave = cot.id ?? cot.folio;
    return this.reutilizandoIds().has(clave) ? 'reutilizando' : 'idle';
  }

  protected estaReutilizando(cot: CotizacionCompleta): boolean {
    return this.reutilizandoIds().has(cot.id ?? cot.folio);
  }

  protected onReutilizarCotizacion(cot: CotizacionCompleta): void {
    const clave = cot.id ?? cot.folio;
    const previo = this.reutilizarTimers.get(clave);
    if (previo) {
      clearTimeout(previo);
    }

    this.reutilizandoIds.update((set) => {
      const siguiente = new Set(set);
      siguiente.add(clave);
      return siguiente;
    });

    this.cargarCotizacion.emit(cot);

    const timer = setTimeout(() => {
      this.reutilizandoIds.update((set) => {
        const siguiente = new Set(set);
        siguiente.delete(clave);
        return siguiente;
      });
      this.reutilizarTimers.delete(clave);
    }, 520);
    this.reutilizarTimers.set(clave, timer);
  }

  protected onIniciarTirar(cotId: string): void {
    if (this.eliminandoId() === cotId || this.tirandoIds().has(cotId)) {
      return;
    }
    this.tirandoIds.update((set) => {
      const siguiente = new Set(set);
      siguiente.add(cotId);
      return siguiente;
    });
  }

  protected onTirarCotizacionDone(
    event: AnimationEvent,
    cotId: string | undefined,
    origen: 'activas' | 'papelera',
  ): void {
    if (!cotId || event.toState !== 'tirando' || event.fromState !== 'idle') {
      return;
    }
    if (origen === 'activas') {
      this.eliminarCotizacion.emit(cotId);
    } else {
      this.eliminarDefinitivo.emit(cotId);
    }
  }

  protected onDeslizarEliminar(cotId: string | undefined): void {
    if (cotId && this.eliminandoId() !== cotId) {
      this.eliminarCotizacion.emit(cotId);
    }
  }

  protected onDeslizarEliminarDefinitivo(cotId: string | undefined): void {
    if (cotId && this.eliminandoId() !== cotId) {
      this.eliminarDefinitivo.emit(cotId);
    }
  }

  private quitarTirando(cotId: string): void {
    if (!this.tirandoIds().has(cotId)) {
      return;
    }
    this.tirandoIds.update((set) => {
      const siguiente = new Set(set);
      siguiente.delete(cotId);
      return siguiente;
    });
  }
}
