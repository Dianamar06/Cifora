import { Pipe, PipeTransform } from '@angular/core';
import { calcularImporteEnCentavos } from '../services/calculadora-fiscal.service';

/**
 * Pure Pipe que calcula el importe exacto de una fila sin efectos secundarios
 * ni mutaciones durante la detección de cambios (Cero errores NG0100).
 */
@Pipe({
  name: 'importeConcepto',
  pure: true,
})
export class ImporteConceptoPipe implements PipeTransform {
  transform(
    cantidad: number | null | undefined,
    precioUnitario: number | null | undefined,
  ): number {
    return calcularImporteEnCentavos(cantidad, precioUnitario) / 100;
  }
}
