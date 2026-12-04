import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ControlContainer, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { reutilizarEnEditorAnimation } from '../../../../core/animations/cotizador.animations';
import { FormAmberOrbitDirective } from '../../directives/form-amber-orbit.directive';
import { ClienteFormControls } from '../../services/cotizacion-form.service';

@Component({
  selector: 'app-cliente-form',
  imports: [ReactiveFormsModule, FormAmberOrbitDirective],
  templateUrl: './cliente-form.component.html',
  animations: [reutilizarEnEditorAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClienteFormComponent {
  private readonly controlContainer = inject(ControlContainer);

  readonly mostrarErrores = input<boolean>(false);
  readonly reutilizadaTrigger = input<number>(0);

  protected get clienteGroup(): FormGroup<ClienteFormControls> {
    return this.controlContainer.control as FormGroup<ClienteFormControls>;
  }

  protected esInvalido(campo: keyof ClienteFormControls): boolean {
    const control = this.clienteGroup.controls[campo];
    return control.invalid && (control.touched || this.mostrarErrores());
  }
}
