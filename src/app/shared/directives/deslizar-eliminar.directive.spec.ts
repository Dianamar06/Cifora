import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DeslizarEliminarDirective } from './deslizar-eliminar.directive';

@Component({
  imports: [DeslizarEliminarDirective],
  template: `
    <div
      class="tarjeta"
      [appDeslizarEliminar]="habilitado()"
      (deslizarEliminar)="eliminaciones.set(eliminaciones() + 1)"
    >
      <button type="button">Acción interna</button>
    </div>
  `,
})
class HostPruebaComponent {
  readonly habilitado = signal(true);
  readonly eliminaciones = signal(0);
}

function crearPointerEvent(
  tipo: string,
  opciones: { clientX?: number; clientY?: number; pointerId?: number; pointerType?: string; button?: number },
): Event {
  const BaseEvent = typeof PointerEvent !== 'undefined' ? PointerEvent : MouseEvent;
  const evento = new BaseEvent(tipo, {
    bubbles: true,
    cancelable: true,
    clientX: opciones.clientX ?? 0,
    clientY: opciones.clientY ?? 0,
    button: opciones.button ?? 0,
  });
  Object.defineProperty(evento, 'pointerId', { value: opciones.pointerId ?? 1 });
  Object.defineProperty(evento, 'pointerType', { value: opciones.pointerType ?? 'touch' });
  return evento;
}

describe('DeslizarEliminarDirective', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [HostPruebaComponent],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debería emitir deslizarEliminar al deslizar horizontalmente más allá del umbral', () => {
    const fixture = TestBed.createComponent(HostPruebaComponent);
    fixture.detectChanges();

    const tarjeta = fixture.nativeElement.querySelector('.tarjeta') as HTMLElement;
    tarjeta.dispatchEvent(crearPointerEvent('pointerdown', { clientX: 200, clientY: 50 }));
    tarjeta.dispatchEvent(crearPointerEvent('pointermove', { clientX: 80, clientY: 54 }));
    fixture.detectChanges();

    expect(tarjeta.getAttribute('data-swipe-ready')).toBe('true');

    tarjeta.dispatchEvent(crearPointerEvent('pointerup', { clientX: 80, clientY: 54 }));
    vi.advanceTimersByTime(160);
    fixture.detectChanges();

    expect(fixture.componentInstance.eliminaciones()).toBe(1);
  });

  it('no debería eliminar si el deslizamiento fue menor al umbral o si está deshabilitado', () => {
    const fixture = TestBed.createComponent(HostPruebaComponent);
    fixture.detectChanges();

    const tarjeta = fixture.nativeElement.querySelector('.tarjeta') as HTMLElement;
    tarjeta.dispatchEvent(crearPointerEvent('pointerdown', { clientX: 200, clientY: 50 }));
    tarjeta.dispatchEvent(crearPointerEvent('pointermove', { clientX: 160, clientY: 50 }));
    tarjeta.dispatchEvent(crearPointerEvent('pointerup', { clientX: 160, clientY: 50 }));
    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    expect(fixture.componentInstance.eliminaciones()).toBe(0);

    fixture.componentInstance.habilitado.set(false);
    fixture.detectChanges();

    tarjeta.dispatchEvent(crearPointerEvent('pointerdown', { clientX: 200, clientY: 50, pointerType: 'mouse' }));
    tarjeta.dispatchEvent(crearPointerEvent('pointermove', { clientX: 40, clientY: 50, pointerType: 'mouse' }));
    tarjeta.dispatchEvent(crearPointerEvent('pointerup', { clientX: 40, clientY: 50, pointerType: 'mouse' }));
    vi.advanceTimersByTime(200);
    fixture.detectChanges();

    expect(fixture.componentInstance.eliminaciones()).toBe(0);
  });
});
