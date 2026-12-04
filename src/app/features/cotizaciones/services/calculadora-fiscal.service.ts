import { Injectable } from '@angular/core';
import { ConceptoItem } from '../models/concepto-item.model';
import { DesgloseTotales, TasaIva } from '../models/desglose-totales.model';

/**
 * Calcula el importe en centavos enteros para evitar imprecisiones de punto flotante.
 */
export function calcularImporteEnCentavos(
  cantidad: number | null | undefined,
  precioUnitario: number | null | undefined,
): number {
  const safeCantidad = Number(cantidad);
  const safePrecio = Number(precioUnitario);

  if (
    !Number.isFinite(safeCantidad) ||
    !Number.isFinite(safePrecio) ||
    safeCantidad <= 0 ||
    safePrecio <= 0
  ) {
    return 0;
  }

  // Escala cantidad a milésimas y precio a centavos antes de operar en enteros
  const cantidadMiles = Math.round(safeCantidad * 1000);
  const precioCentavos = Math.round(safePrecio * 100);

  return Math.round((cantidadMiles * precioCentavos) / 1000);
}

/**
 * Servicio puro sin estado encargado exclusivamente del cálculo fiscal (Principio S - SOLID).
 */
@Injectable({ providedIn: 'root' })
export class CalculadoraFiscalService {
  calcularImporteConcepto(
    cantidad: number | null | undefined,
    precioUnitario: number | null | undefined,
  ): number {
    return calcularImporteEnCentavos(cantidad, precioUnitario) / 100;
  }

  calcularTotales(items: readonly ConceptoItem[], tasaIva: TasaIva): DesgloseTotales {
    const subtotalCentavos = items.reduce(
      (acumulado, item) =>
        acumulado + calcularImporteEnCentavos(item.cantidad, item.precioUnitario),
      0,
    );

    const tasaPorcentaje = Math.round(tasaIva * 100);
    const ivaCentavos = Math.round((subtotalCentavos * tasaPorcentaje) / 100);
    const totalCentavos = subtotalCentavos + ivaCentavos;

    return {
      subtotal: subtotalCentavos / 100,
      iva: ivaCentavos / 100,
      total: totalCentavos / 100,
    };
  }
}
