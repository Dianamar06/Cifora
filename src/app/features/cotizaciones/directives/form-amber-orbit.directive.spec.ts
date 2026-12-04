import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { FormAmberOrbitDirective } from './form-amber-orbit.directive';

@Component({
  imports: [ReactiveFormsModule, FormAmberOrbitDirective],
  template: `
    <section [formGroup]="grupo" [appFormAmberOrbit]="grupo" class="recuadro">
      <input id="campoNombre" type="text" formControlName="nombre" />
      <input id="campoCorreo" type="email" formControlName="correo" />
    </section>
  `,
})
class HostOrbitaPruebaComponent {
  readonly grupo = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    correo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
}

describe('FormAmberOrbitDirective', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostOrbitaPruebaComponent],
    }).compileComponents();
  });

  it('debería iniciar en idle, girar en ámbar mientras está en llenado inválido y quedar estático al completarse', () => {
    const fixture = TestBed.createComponent(HostOrbitaPruebaComponent);
    fixture.detectChanges();

    const recuadro = fixture.nativeElement.querySelector('.recuadro') as HTMLElement;
    expect(recuadro.getAttribute('data-amber-state')).toBe('idle');

    const inputNombre = fixture.nativeElement.querySelector('#campoNombre') as HTMLInputElement;
    inputNombre.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    fixture.detectChanges();

    expect(recuadro.getAttribute('data-amber-state')).toBe('orbit');

    fixture.componentInstance.grupo.patchValue({
      nombre: 'Estudio Norte',
      correo: 'hola@estudionorte.mx',
    });
    fixture.detectChanges();

    expect(recuadro.getAttribute('data-amber-state')).toBe('complete');

    // Si vuelve a ser inválido, regresa al estado de órbita
    fixture.componentInstance.grupo.controls.correo.setValue('');
    fixture.componentInstance.grupo.controls.correo.markAsDirty();
    fixture.detectChanges();

    expect(recuadro.getAttribute('data-amber-state')).toBe('orbit');
  });
});
