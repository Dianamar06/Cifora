import { InjectionToken } from '@angular/core';
import { ExportadorDocumento } from '../ports/exportador-documento.port';

/**
 * Token de inyección para desacoplar la implementación de exportación PDF (Principio D - SOLID).
 */
export const EXPORTADOR_TOKEN = new InjectionToken<ExportadorDocumento>('EXPORTADOR_TOKEN');
