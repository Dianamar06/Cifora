import { UsuarioPerfil } from '../../../core/auth/models/usuario-perfil.model';
import { NegocioInfo } from '../../../core/user/models/usuario-documento.model';
import { ClienteInfo } from './cliente-info.model';
import { ConceptoItem } from './concepto-item.model';
import { DesgloseTotales, TasaIva } from './desglose-totales.model';

/**
 * Documento completo listo para ser exportado o persistido.
 */
export interface CotizacionCompleta {
  readonly id?: string;
  readonly userId?: string;
  readonly creadoEn?: string;
  readonly eliminadaEn?: string | null;
  readonly folio: string;
  readonly cliente: ClienteInfo;
  readonly conceptos: readonly ConceptoItem[];
  readonly tasaIva: TasaIva;
  readonly totales: DesgloseTotales;
  readonly emitidoPor?: UsuarioPerfil;
  readonly negocioEmisor?: NegocioInfo;
}
