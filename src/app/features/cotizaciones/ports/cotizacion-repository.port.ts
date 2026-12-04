import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { CotizacionCompleta } from '../models/cotizacion-completa.model';

/**
 * Contrato de repositorio para desacoplar los componentes de @angular/fire/firestore
 * siguiendo el Principio de Inversión de Dependencias (DIP).
 */
export interface CotizacionRepository {
  guardar(cotizacion: CotizacionCompleta): Promise<string>;
  obtenerPorUsuario(userId: string): Observable<CotizacionCompleta[]>;
  eliminar(id: string): Promise<void>;
  moverAPapelera?(id: string): Promise<void>;
  restaurar?(id: string): Promise<void>;
}

export const COTIZACION_REPO_TOKEN = new InjectionToken<CotizacionRepository>(
  'COTIZACION_REPO_TOKEN',
);
