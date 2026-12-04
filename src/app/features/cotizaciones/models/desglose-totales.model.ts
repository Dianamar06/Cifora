/**
 * Tasas de IVA permitidas por la regla de negocio (16% general o 0% exento/tasa cero).
 */
export type TasaIva = 0 | 0.16;

/**
 * Desglose fiscal calculado para la cotización.
 */
export interface DesgloseTotales {
  readonly subtotal: number;
  readonly iva: number;
  readonly total: number;
}
