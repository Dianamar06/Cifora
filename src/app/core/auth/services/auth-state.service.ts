import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { USUARIO_REPO_TOKEN } from '../../user/ports/usuario-repository.port';
import { AUTH_PORT_TOKEN } from '../tokens/auth-port.token';

/**
 * Servicio de estado reactivo de autenticación mediante Signals.
 * Depende únicamente de abstracciones (AUTH_PORT_TOKEN y USUARIO_REPO_TOKEN).
 */
@Injectable({ providedIn: 'root' })
export class AuthStateService {
  private readonly authPort = inject(AUTH_PORT_TOKEN);
  private readonly usuarioRepo = inject(USUARIO_REPO_TOKEN, { optional: true });
  private ultimoUidSincronizado: string | null = null;

  readonly usuario = toSignal(this.authPort.usuarioActual$, { initialValue: undefined });
  readonly estaAutenticado = computed(() => Boolean(this.usuario()));
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const perfil = this.usuario();
      if (!perfil) {
        if (perfil === null) {
          this.ultimoUidSincronizado = null;
        }
        return;
      }

      if (this.usuarioRepo && this.ultimoUidSincronizado !== perfil.uid) {
        this.ultimoUidSincronizado = perfil.uid;
        void this.usuarioRepo.asegurarUsuario(perfil).catch(() => undefined);
      }
    });
  }

  iniciarSesionConGoogle(): Promise<boolean> {
    return this.ejecutarAccion(
      () => this.authPort.iniciarSesionConGoogle(),
      'No fue posible iniciar sesión con Google.',
    );
  }

  iniciarSesionConCorreo(correo: string, contrasena: string): Promise<boolean> {
    return this.ejecutarAccion(
      () => this.authPort.iniciarSesionConCorreo(correo, contrasena),
      'No fue posible iniciar sesión con correo y contraseña.',
    );
  }

  registrarConCorreo(nombre: string, correo: string, contrasena: string): Promise<boolean> {
    return this.ejecutarAccion(
      () => this.authPort.registrarConCorreo(nombre, correo, contrasena),
      'No fue posible crear la cuenta.',
    );
  }

  async actualizarNombre(nombre: string): Promise<boolean> {
    const perfil = this.usuario();
    if (!perfil) {
      return false;
    }

    return this.ejecutarAccion(async () => {
      if (this.authPort.actualizarNombre) {
        await this.authPort.actualizarNombre(nombre);
      }
      if (this.usuarioRepo) {
        await this.usuarioRepo.actualizarPerfil(perfil.uid, { nombre: nombre.trim() });
      }
    }, 'No fue posible actualizar tu nombre de usuario.');
  }

  async cerrarSesion(): Promise<void> {
    await this.ejecutarAccion(
      () => this.authPort.cerrarSesion(),
      'No fue posible cerrar la sesión.',
    );
  }

  limpiarError(): void {
    this.error.set(null);
  }

  private async ejecutarAccion(
    accion: () => Promise<unknown>,
    mensajeFallback: string,
  ): Promise<boolean> {
    this.cargando.set(true);
    this.error.set(null);
    try {
      await accion();
      return true;
    } catch (err: unknown) {
      const bruto = err instanceof Error ? err.message : mensajeFallback;
      const mensaje =
        bruto.includes('permission-denied') || bruto.includes('insufficient permissions')
          ? 'Faltan permisos en Cloud Firestore para guardar la colección "usuarios". Actualiza las reglas en Firebase Console.'
          : bruto;
      this.error.set(mensaje);
      return false;
    } finally {
      this.cargando.set(false);
    }
  }
}
