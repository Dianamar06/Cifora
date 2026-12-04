import {
  Directive,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { merge } from 'rxjs';

export type EstadoOrbitaAmbar = 'idle' | 'orbit' | 'complete';

/**
 * Observa reactivamente un FormGroup o FormArray mediante Signals y controla
 * el borde Ámbar (#D97706) del recuadro anfitrión:
 * - `'orbit'`: mientras se está llenando o tiene foco y aún es inválido, muestra el haz giratorio.
 * - `'complete'`: en cuanto todos los campos requeridos son válidos, detiene el giro y fija un borde sólido Ámbar.
 */
@Directive({
  selector: '[appFormAmberOrbit]',
  host: {
    class: 'cifora-amber-frame',
    '[attr.data-amber-state]': 'estado()',
    '(focusin)': 'onFocusIn()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class FormAmberOrbitDirective {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly control = input.required<AbstractControl>({ alias: 'appFormAmberOrbit' });

  private readonly esValido = signal(false);
  private readonly interactuado = signal(false);
  private readonly enfocado = signal(false);

  readonly estado = computed<EstadoOrbitaAmbar>(() => {
    if (this.esValido()) {
      return 'complete';
    }
    if (this.enfocado() || this.interactuado()) {
      return 'orbit';
    }
    return 'idle';
  });

  constructor() {
    effect((onCleanup) => {
      const ctrl = this.control();
      const sincronizar = (): void => {
        this.esValido.set(ctrl.valid);
        this.interactuado.set(ctrl.dirty || ctrl.touched);
      };

      sincronizar();
      const sub = merge(ctrl.statusChanges, ctrl.valueChanges).subscribe(() => {
        sincronizar();
      });

      onCleanup(() => {
        sub.unsubscribe();
      });
    });
  }

  protected onFocusIn(): void {
    this.enfocado.set(true);
  }

  protected onFocusOut(event: FocusEvent): void {
    const siguiente = event.relatedTarget as Node | null;
    if (siguiente && this.hostRef.nativeElement.contains(siguiente)) {
      return;
    }
    this.enfocado.set(false);
    const ctrl = this.control();
    this.interactuado.set(ctrl.dirty || ctrl.touched);
  }
}
