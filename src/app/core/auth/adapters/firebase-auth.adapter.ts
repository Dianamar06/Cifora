import { Injectable, inject } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  User,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from '@angular/fire/auth';
import { Observable, Subject, catchError, map, merge, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { UsuarioPerfil } from '../models/usuario-perfil.model';
import { AuthProviderPort } from '../ports/auth-provider.port';

/**
 * Deriva un nombre legible desde un correo electrónico cuando Firebase Auth
 * aún no tiene un displayName asignado (ej. cuentas creadas desde consola).
 */
export function derivarNombreDesdeCorreo(correo: string | null | undefined): string {
  const local = correo?.split('@')[0]?.trim();
  if (!local) {
    return 'Usuario';
  }

  const palabras = local
    .split(/[._-]+/)
    .map((segmento) => segmento.trim())
    .filter((segmento) => segmento.length > 0)
    .map((segmento) => segmento[0].toUpperCase() + segmento.slice(1).toLowerCase());

  return palabras.length > 0 ? palabras.join(' ') : local;
}

/**
 * Adaptador concreto que conecta AuthProviderPort con @angular/fire/auth
 * soportando Google Sign-In y Correo/Contraseña.
 */
@Injectable()
export class FirebaseAuthAdapter extends AuthProviderPort {
  private readonly auth = inject(Auth);
  private readonly perfilActualizado$ = new Subject<UsuarioPerfil>();

  readonly usuarioActual$: Observable<UsuarioPerfil | null> = merge(
    authState(this.auth).pipe(
      map((user) => (user ? this.mapearUsuario(user) : null)),
      catchError(() => of(null)),
    ),
    this.perfilActualizado$.asObservable(),
  );

  iniciarSesionConGoogle(): Promise<UsuarioPerfil> {
    return this.ejecutarAutenticacion(async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(this.auth, provider);
      return this.mapearUsuario(credential.user);
    });
  }

  iniciarSesionConCorreo(correo: string, contrasena: string): Promise<UsuarioPerfil> {
    return this.ejecutarAutenticacion(async () => {
      const credential = await signInWithEmailAndPassword(
        this.auth,
        correo.trim(),
        contrasena,
      );
      return this.mapearUsuario(credential.user);
    });
  }

  registrarConCorreo(nombre: string, correo: string, contrasena: string): Promise<UsuarioPerfil> {
    return this.ejecutarAutenticacion(async () => {
      const nombreLimpio = nombre.trim();
      const correoLimpio = correo.trim();
      const credential = await createUserWithEmailAndPassword(
        this.auth,
        correoLimpio,
        contrasena,
      );
      await updateProfile(credential.user, { displayName: nombreLimpio });

      const perfil: UsuarioPerfil = {
        uid: credential.user.uid,
        nombre: nombreLimpio || derivarNombreDesdeCorreo(credential.user.email ?? correoLimpio),
        correo: credential.user.email?.trim() || correoLimpio,
        photoUrl: credential.user.photoURL,
        proveedor: 'correo',
      };
      this.perfilActualizado$.next(perfil);
      return perfil;
    });
  }

  async actualizarNombre(nombre: string): Promise<UsuarioPerfil> {
    const usuarioActual = this.auth.currentUser;
    if (!usuarioActual) {
      throw new Error('No hay una sesión activa para actualizar el perfil.');
    }

    const nombreLimpio = nombre.trim();
    await updateProfile(usuarioActual, { displayName: nombreLimpio });

    const perfilActualizado: UsuarioPerfil = this.mapearUsuario({
      ...usuarioActual,
      displayName: nombreLimpio,
    } as User);
    this.perfilActualizado$.next(perfilActualizado);
    return perfilActualizado;
  }

  async cerrarSesion(): Promise<void> {
    await signOut(this.auth);
  }

  private async ejecutarAutenticacion(
    operacion: () => Promise<UsuarioPerfil>,
  ): Promise<UsuarioPerfil> {
    if (this.tieneCredencialesPlaceholder()) {
      throw new Error(
        'Configura tus credenciales reales de Firebase en src/environments/environment.ts antes de iniciar sesión.',
      );
    }

    try {
      return await operacion();
    } catch (error: unknown) {
      throw new Error(this.traducirErrorFirebase(error));
    }
  }

  private mapearUsuario(user: User): UsuarioPerfil {
    const correo = user.email?.trim() || 'Sin correo registrado';
    const usaGoogle = user.providerData?.some((p) => p.providerId === 'google.com') ?? false;
    return {
      uid: user.uid,
      nombre: user.displayName?.trim() || derivarNombreDesdeCorreo(user.email),
      correo,
      photoUrl: user.photoURL,
      proveedor: usaGoogle ? 'google' : 'correo',
    };
  }

  private tieneCredencialesPlaceholder(): boolean {
    const { apiKey, projectId } = environment.firebase;
    return (
      !apiKey ||
      apiKey.includes('PEGA_AQUI') ||
      !projectId ||
      projectId === 'tu-proyecto-id'
    );
  }

  private traducirErrorFirebase(error: unknown): string {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = String((error as { code: unknown }).code);
      switch (code) {
        case 'auth/popup-closed-by-user':
          return 'Se cerró la ventana de inicio de sesión antes de completar la autenticación.';
        case 'auth/popup-blocked':
          return 'El navegador bloqueó la ventana emergente de Google. Permite popups para continuar.';
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          return 'Correo electrónico o contraseña incorrectos.';
        case 'auth/email-already-in-use':
          return 'Ya existe una cuenta registrada con este correo electrónico.';
        case 'auth/weak-password':
          return 'La contraseña debe tener al menos 6 caracteres.';
        case 'auth/invalid-email':
          return 'El formato del correo electrónico no es válido.';
        case 'auth/too-many-requests':
          return 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.';
        case 'auth/operation-not-allowed':
          return 'Este método de acceso no está habilitado en Firebase Authentication.';
        case 'auth/user-disabled':
          return 'Esta cuenta de usuario ha sido deshabilitada.';
        case 'auth/invalid-api-key':
        case 'auth/configuration-not-found':
          return 'La configuración de Firebase Auth no es válida o el proveedor no está habilitado en tu proyecto.';
        case 'auth/unauthorized-domain':
          return 'Este dominio no está autorizado en Firebase Authentication (agrega localhost en la consola).';
        case 'auth/network-request-failed':
          return 'No se pudo conectar con Firebase. Verifica tu conexión a internet.';
        default:
          return `Error de autenticación (${code}). Intenta nuevamente.`;
      }
    }
    return 'Ocurrió un error inesperado al autenticar tu cuenta.';
  }
}
