/**
 * Datos fiscales y de contacto del cliente receptor de la cotización.
 */
export interface ClienteInfo {
  readonly razonSocial: string;
  readonly rfc: string;
  readonly correo: string;
  readonly fechaEmision: string;
}
