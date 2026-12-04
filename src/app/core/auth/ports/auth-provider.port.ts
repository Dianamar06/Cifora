import { Observable } from 'rxjs';
import { UsuarioPerfil } from '../models/usuario-perfil.model';

/**
 * Puerto de autenticación (Principios Abierto/Cerrado y Sustitución de Liskov).
 * Desacopla la lógica de aplicación y los guards del proveedor concreto (@angular/fire/auth).
 */
export abstract class AuthProviderPort {
  abstract readonly usuarioActual$: Observable<UsuarioPerfil | null>;
  abstract iniciarSesionConGoogle(): Promise<UsuarioPerfil>;
  abstract iniciarSesionConCorreo(correo: string, contrasena: string): Promise<UsuarioPerfil>;
  abstract registrarConCorreo(
    nombre: string,
    correo: string,
    contrasena: string,
  ): Promise<UsuarioPerfil>;
  abstract actualizarNombre?(nombre: string): Promise<UsuarioPerfil>;
  abstract cerrarSesion(): Promise<void>;
}
