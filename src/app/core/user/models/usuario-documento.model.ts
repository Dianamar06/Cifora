export interface NegocioInfo {
  readonly nombreComercial: string;
  readonly correoContacto: string;
  readonly rfc: string;
  readonly telefono: string;
}

export interface PreferenciasCotizacion {
  readonly moneda: 'MXN' | 'USD';
  readonly vigenciaDias: number;
  readonly aplicarIvaDefault: boolean;
}

/**
 * Documento persistido en Cloud Firestore (colección `usuarios`) con el UID como ID.
 */
export interface UsuarioDocumento {
  readonly id: string;
  readonly nombre: string;
  readonly correo: string;
  readonly photoUrl: string | null;
  readonly idioma?: string;
  readonly zonaHoraria?: string;
  readonly temaPreferido?: 'claro' | 'oscuro';
  readonly negocio?: NegocioInfo;
  readonly preferencias?: PreferenciasCotizacion;
  readonly creadoEn: string;
  readonly actualizadoEn: string;
}
