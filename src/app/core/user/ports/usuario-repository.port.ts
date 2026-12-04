import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { UsuarioPerfil } from '../../auth/models/usuario-perfil.model';
import { UsuarioDocumento } from '../models/usuario-documento.model';

export type ActualizacionUsuarioDatos = Partial<
  Pick<
    UsuarioDocumento,
    | 'nombre'
    | 'idioma'
    | 'zonaHoraria'
    | 'temaPreferido'
    | 'negocio'
    | 'preferencias'
  >
>;

/**
 * Puerto de repositorio de usuarios para desacoplar perfil y preferencias de Firestore (DIP).
 */
export interface UsuarioRepository {
  asegurarUsuario(perfil: UsuarioPerfil): Promise<UsuarioDocumento>;
  obtenerPorId$(id: string): Observable<UsuarioDocumento | null>;
  actualizarPerfil(id: string, datos: ActualizacionUsuarioDatos): Promise<void>;
}

export const USUARIO_REPO_TOKEN = new InjectionToken<UsuarioRepository>('USUARIO_REPO_TOKEN');
