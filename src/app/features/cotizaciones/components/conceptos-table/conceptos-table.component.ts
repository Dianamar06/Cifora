import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { ControlContainer, FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  filaConceptoAnimation,
  reutilizarEnEditorAnimation,
} from '../../../../core/animations/cotizador.animations';
import { DeslizarEliminarDirective } from '../../../../shared/directives/deslizar-eliminar.directive';
import { FormAmberOrbitDirective } from '../../directives/form-amber-orbit.directive';
import { ImporteConceptoPipe } from '../../pipes/importe-concepto.pipe';
import { ConceptoFormControls } from '../../services/cotizacion-form.service';

@Component({
  selector: 'app-conceptos-table',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    ImporteConceptoPipe,
    DeslizarEliminarDirective,
    FormAmberOrbitDirective,
  ],
  templateUrl: './conceptos-table.component.html',
  animations: [filaConceptoAnimation, reutilizarEnEditorAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConceptosTableComponent {
  private readonly controlContainer = inject(ControlContainer);

  readonly mostrarErrores = input<boolean>(false);
  readonly reutilizadaTrigger = input<number>(0);
  readonly agregarConcepto = output<void>();
  readonly eliminarConcepto = output<number>();

  protected get conceptosArray(): FormArray<FormGroup<ConceptoFormControls>> {
    return this.controlContainer.control as FormArray<FormGroup<ConceptoFormControls>>;
  }

  protected esInvalido(
    grupo: FormGroup<ConceptoFormControls>,
    campo: keyof ConceptoFormControls,
  ): boolean {
    const control = grupo.controls[campo];
    return control.invalid && (control.touched || this.mostrarErrores());
  }
}
