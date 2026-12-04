/**
 * Partida individual (producto o servicio) dentro de una cotización.
 */
export interface ConceptoItem {
  readonly descripcion: string;
  readonly cantidad: number;
  readonly precioUnitario: number;
}
