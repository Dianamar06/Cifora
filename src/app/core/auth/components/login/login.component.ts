import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { CiforaLogoComponent } from '../../../../shared/components/cifora-logo/cifora-logo.component';
import {
  authTabTransitionAnimation,
  loginEnterAnimation,
} from '../../../animations/cotizador.animations';
import { AuthStateService } from '../../services/auth-state.service';
import { SessionTimeoutService } from '../../services/session-timeout.service';

export type ModoAuth = 'login' | 'registro';

interface LoginFormControls {
  readonly correo: FormControl<string>;
  readonly contrasena: FormControl<string>;
}

interface RegistroFormControls {
  readonly nombre: FormControl<string>;
  readonly correo: FormControl<string>;
  readonly contrasena: FormControl<string>;
  readonly confirmarContrasena: FormControl<string>;
}

/**
 * Validador cruzado que exige coincidencia exacta entre contraseña y confirmación.
 */
export const contrasenasCoincidenValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const contrasena = control.get('contrasena')?.value as string | undefined;
  const confirmar = control.get('confirmarContrasena')?.value as string | undefined;

  if (!contrasena || !confirmar) {
    return null;
  }

  return contrasena === confirmar ? null : { contrasenasNoCoinciden: true };
};

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CiforaLogoComponent],
  templateUrl: './login.component.html',
  animations: [authTabTransitionAnimation, loginEnterAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  protected readonly authState = inject(AuthStateService);
  protected readonly sessionTimeout = inject(SessionTimeoutService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly modo = signal<ModoAuth>('login');

  protected readonly loginForm: FormGroup<LoginFormControls> = this.fb.group({
    correo: this.fb.control('', [Validators.required, Validators.email]),
    contrasena: this.fb.control('', [Validators.required, Validators.minLength(6)]),
  });

  protected readonly registroForm: FormGroup<RegistroFormControls> = this.fb.group(
    {
      nombre: this.fb.control('', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(80),
      ]),
      correo: this.fb.control('', [Validators.required, Validators.email]),
      contrasena: this.fb.control('', [Validators.required, Validators.minLength(6)]),
      confirmarContrasena: this.fb.control('', [Validators.required]),
    },
    { validators: contrasenasCoincidenValidator },
  );

  protected cambiarModo(nuevoModo: ModoAuth): void {
    if (this.modo() !== nuevoModo) {
      this.authState.limpiarError();
      this.modo.set(nuevoModo);
    }
  }

  protected async onLoginSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { correo, contrasena } = this.loginForm.getRawValue();
    const autenticado = await this.authState.iniciarSesionConCorreo(correo, contrasena);
    if (autenticado) {
      await this.router.navigate(['/cotizador']);
    }
  }

  protected async onRegistroSubmit(): Promise<void> {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      return;
    }

    const { nombre, correo, contrasena } = this.registroForm.getRawValue();
    const autenticado = await this.authState.registrarConCorreo(nombre, correo, contrasena);
    if (autenticado) {
      await this.router.navigate(['/cotizador']);
    }
  }

  protected async onContinuarConGoogle(): Promise<void> {
    const autenticado = await this.authState.iniciarSesionConGoogle();
    if (autenticado) {
      await this.router.navigate(['/cotizador']);
    }
  }

  protected esCampoLoginInvalido(campo: keyof LoginFormControls): boolean {
    const control = this.loginForm.controls[campo];
    return control.invalid && control.touched;
  }

  protected esCampoRegistroInvalido(campo: keyof RegistroFormControls): boolean {
    const control = this.registroForm.controls[campo];
    return control.invalid && control.touched;
  }

  protected mostrarErrorCoincidencia(): boolean {
    const confirmar = this.registroForm.controls.confirmarContrasena;
    return (
      this.registroForm.hasError('contrasenasNoCoinciden') &&
      (confirmar.touched || confirmar.dirty)
    );
  }
}
