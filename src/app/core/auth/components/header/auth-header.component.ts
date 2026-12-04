import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CiforaLogoComponent } from '../../../../shared/components/cifora-logo/cifora-logo.component';
import { UsuarioPerfil } from '../../models/usuario-perfil.model';

@Component({
  selector: 'app-auth-header',
  imports: [RouterLink, CiforaLogoComponent],
  templateUrl: './auth-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthHeaderComponent {
  readonly usuario = input.required<UsuarioPerfil>();
  readonly cargando = input<boolean>(false);
  readonly canInstall = input<boolean>(false);
  readonly notificacionesActivas = input<boolean>(false);
  readonly modoOscuro = input<boolean>(false);
  readonly rutaActiva = input<'cotizador' | 'perfil'>('cotizador');

  readonly cerrarSesion = output<void>();
  readonly instalarApp = output<void>();
  readonly activarNotificaciones = output<void>();
  readonly alternarTema = output<void>();

  protected readonly avatarFallido = signal(false);

  protected readonly iniciales = computed(() => {
    const partes = this.usuario().nombre.trim().split(/\s+/);
    const primera = partes[0]?.[0] ?? 'U';
    const segunda = partes[1]?.[0] ?? '';
    return `${primera}${segunda}`.toUpperCase();
  });

  protected onAvatarError(): void {
    this.avatarFallido.set(true);
  }
}
