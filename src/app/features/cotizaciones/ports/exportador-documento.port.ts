import { CotizacionCompleta } from '../models/cotizacion-completa.model';

/**
 * Abstracción para exportación de cotizaciones (Principios O y L de SOLID).
 * Permite sustituir jsPDF por pdfmake u otro generador sin tocar la lógica de negocio.
 */
export abstract class ExportadorDocumento {
  abstract exportar(cotizacion: CotizacionCompleta): Promise<void>;
}
