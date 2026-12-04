import { Injectable, inject } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  Validators,
} from '@angular/forms';
import { ClienteInfo } from '../models/cliente-info.model';
import { ConceptoItem } from '../models/concepto-item.model';

export interface ClienteFormControls {
  readonly razonSocial: FormControl<string>;
  readonly rfc: FormControl<string>;
  readonly correo: FormControl<string>;
  readonly fechaEmision: FormControl<string>;
}

export interface ConceptoFormControls {
  readonly descripcion: FormControl<string>;
  readonly cantidad: FormControl<number>;
  readonly precioUnitario: FormControl<number>;
}

export interface CotizacionFormControls {
  readonly cliente: FormGroup<ClienteFormControls>;
  readonly conceptos: FormArray<FormGroup<ConceptoFormControls>>;
}

/**
 * Servicio con única responsabilidad de construir, tipar y manipular
 * el FormGroup y FormArray de cotizaciones (Principio S - SOLID).
 */
@Injectable({ providedIn: 'root' })
export class CotizacionFormService {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly form: FormGroup<CotizacionFormControls> = this.construirFormulario();

  get clienteGroup(): FormGroup<ClienteFormControls> {
    return this.form.controls.cliente;
  }

  get conceptosArray(): FormArray<FormGroup<ConceptoFormControls>> {
    return this.form.controls.conceptos;
  }

  crearConceptoGroup(inicial?: Partial<ConceptoItem>): FormGroup<ConceptoFormControls> {
    return this.fb.group<ConceptoFormControls>({
      descripcion: this.fb.control(inicial?.descripcion ?? '', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(200),
      ]),
      cantidad: this.fb.control(inicial?.cantidad ?? 1, [
        Validators.required,
        Validators.min(0.01),
      ]),
      precioUnitario: this.fb.control(inicial?.precioUnitario ?? 0, [
        Validators.required,
        Validators.min(0),
      ]),
    });
  }

  agregarConcepto(inicial?: Partial<ConceptoItem>): void {
    this.conceptosArray.push(this.crearConceptoGroup(inicial));
  }

  eliminarConcepto(indice: number): boolean {
    if (this.conceptosArray.length <= 1) {
      return false;
    }
    if (indice < 0 || indice >= this.conceptosArray.length) {
      return false;
    }
    this.conceptosArray.removeAt(indice);
    return true;
  }

  obtenerClienteInfo(): ClienteInfo {
    return this.clienteGroup.getRawValue();
  }

  obtenerConceptos(): readonly ConceptoItem[] {
    return this.conceptosArray.getRawValue();
  }

  cargarCotizacion(cliente: ClienteInfo, conceptos: readonly ConceptoItem[]): void {
    this.clienteGroup.reset({
      razonSocial: cliente.razonSocial,
      rfc: cliente.rfc,
      correo: cliente.correo,
      fechaEmision: cliente.fechaEmision,
    });
    this.conceptosArray.clear();
    const items = conceptos.length > 0 ? conceptos : [{}];
    for (const item of items) {
      this.conceptosArray.push(this.crearConceptoGroup(item));
    }
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  reiniciar(): void {
    this.clienteGroup.reset({
      razonSocial: '',
      rfc: '',
      correo: '',
      fechaEmision: this.obtenerFechaHoyIso(),
    });
    this.conceptosArray.clear();
    this.conceptosArray.push(this.crearConceptoGroup());
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private construirFormulario(): FormGroup<CotizacionFormControls> {
    return this.fb.group<CotizacionFormControls>({
      cliente: this.fb.group<ClienteFormControls>({
        razonSocial: this.fb.control('', [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(160),
        ]),
        rfc: this.fb.control('', [
          Validators.required,
          Validators.minLength(9),
          Validators.maxLength(18),
          Validators.pattern(/^[A-Za-z0-9&Ññ-]+$/),
        ]),
        correo: this.fb.control('', [Validators.required, Validators.email]),
        fechaEmision: this.fb.control(this.obtenerFechaHoyIso(), [Validators.required]),
      }),
      conceptos: this.fb.array<FormGroup<ConceptoFormControls>>([this.crearConceptoGroup()]),
    });
  }

  private obtenerFechaHoyIso(): string {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
}
