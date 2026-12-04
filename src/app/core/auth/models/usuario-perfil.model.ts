/**
 * Perfil mínimo del usuario autenticado (Principio de Segregación de Interfaces).
 */
export interface UsuarioPerfil {
  readonly uid: string;
  readonly nombre: string;
  readonly correo: string;
  readonly photoUrl: string | null;
  readonly proveedor?: 'google' | 'correo';
}
