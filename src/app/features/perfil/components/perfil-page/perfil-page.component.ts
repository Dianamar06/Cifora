import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import {
  pageEnterAnimation,
  staggerCardsAnimation,
} from '../../../../core/animations/cotizador.animations';
import { AuthHeaderComponent } from '../../../../core/auth/components/header/auth-header.component';
import { AuthStateService } from '../../../../core/auth/services/auth-state.service';
import {
  OPCIONES_INACTIVIDAD_MINUTOS,
  SessionTimeoutService,
} from '../../../../core/auth/services/session-timeout.service';
import { NOTIFICADOR_TOKEN } from '../../../../core/notifications/ports/notificador.port';
import { NotificacionEstadoService } from '../../../../core/notifications/services/notificacion-estado.service';
import { NotificacionToastService } from '../../../../core/notifications/services/notificacion-toast.service';
import { PwaInstallService } from '../../../../core/pwa/services/pwa-install.service';
import { ThemeService } from '../../../../core/theme/services/theme.service';
import { UsuarioDocumento } from '../../../../core/user/models/usuario-documento.model';
import { USUARIO_REPO_TOKEN } from '../../../../core/user/ports/usuario-repository.port';
import { CotizacionCompleta } from '../../../cotizaciones/models/cotizacion-completa.model';
import { COTIZACION_REPO_TOKEN } from '../../../cotizaciones/ports/cotizacion-repository.port';

@Component({
  selector: 'app-perfil-page',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DatePipe, AuthHeaderComponent],
  templateUrl: './perfil-page.component.html',
  animations: [pageEnterAnimation, staggerCardsAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerfilPageComponent {
  protected readonly authState = inject(AuthStateService);
  protected readonly sessionTimeout = inject(SessionTimeoutService);
  protected readonly themeService = inject(ThemeService);
  protected readonly opcionesInactividad = OPCIONES_INACTIVIDAD_MINUTOS;
  protected readonly pwaInstall = inject(PwaInstallService);
  private readonly notificador = inject(NOTIFICADOR_TOKEN);
  private readonly notificacionEstado = inject(NotificacionEstadoService);
  private readonly toastService = inject(NotificacionToastService);
  private readonly cotizacionRepo = inject(COTIZACION_REPO_TOKEN);
  private readonly usuarioRepo = inject(USUARIO_REPO_TOKEN, { optional: true });
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly notificacionesActivas = this.notificacionEstado.notificationsEnabled;
  protected readonly guardandoPerfil = signal<boolean>(false);
  protected readonly errorPerfil = signal<string | null>(null);

  protected readonly ajustesForm = this.fb.group({
    nombre: this.fb.control('', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(80),
    ]),
    idioma: this.fb.control('Español (México)'),
    zonaHoraria: this.fb.control('Ciudad de México (UTC-6)'),
    negocio: this.fb.group({
      nombreComercial: this.fb.control(''),
      correoContacto: this.fb.control('', [Validators.email]),
      rfc: this.fb.control(''),
      telefono: this.fb.control(''),
    }),
    preferencias: this.fb.group({
      moneda: this.fb.control<'MXN' | 'USD'>('MXN'),
      vigenciaDias: this.fb.control(30),
      aplicarIvaDefault: this.fb.control(true),
    }),
  });

  protected readonly usuarioDoc = toSignal(
    toObservable(this.authState.usuario).pipe(
      switchMap((usuario) => {
        if (!usuario || !this.usuarioRepo) {
          return of<UsuarioDocumento | null>(null);
        }
        return this.usuarioRepo
          .obtenerPorId$(usuario.uid)
          .pipe(catchError(() => of<UsuarioDocumento | null>(null)));
      }),
    ),
    { initialValue: null as UsuarioDocumento | null },
  );

  protected readonly cotizacionesUsuario = toSignal(
    toObservable(this.authState.usuario).pipe(
      switchMap((usuario) => {
        if (!usuario) {
          return of<readonly CotizacionCompleta[]>([]);
        }
        return this.cotizacionRepo
          .obtenerPorUsuario(usuario.uid)
          .pipe(
            map((items) => items.filter((item) => !item.eliminadaEn)),
            catchError(() => of<readonly CotizacionCompleta[]>([])),
          );
      }),
    ),
    { initialValue: [] as readonly CotizacionCompleta[] },
  );

  protected readonly montoAcumulado = computed(() =>
    this.cotizacionesUsuario().reduce((acc, item) => acc + item.totales.total, 0),
  );

  protected readonly iniciales = computed(() => {
    const nombre = this.authState.usuario()?.nombre ?? 'U';
    const partes = nombre.trim().split(/\s+/);
    const primera = partes[0]?.[0] ?? 'U';
    const segunda = partes[1]?.[0] ?? '';
    return `${primera}${segunda}`.toUpperCase();
  });

  constructor() {
    effect(() => {
      const usuario = this.authState.usuario();
      const doc = this.usuarioDoc();
      if (!usuario || this.ajustesForm.dirty) {
        return;
      }

      this.ajustesForm.patchValue(
        {
          nombre: doc?.nombre ?? usuario.nombre,
          idioma: doc?.idioma ?? 'Español (México)',
          zonaHoraria: doc?.zonaHoraria ?? 'Ciudad de México (UTC-6)',
          negocio: {
            nombreComercial: doc?.negocio?.nombreComercial ?? '',
            correoContacto: doc?.negocio?.correoContacto ?? usuario.correo,
            rfc: doc?.negocio?.rfc ?? '',
            telefono: doc?.negocio?.telefono ?? '',
          },
          preferencias: {
            moneda: doc?.preferencias?.moneda ?? 'MXN',
            vigenciaDias: doc?.preferencias?.vigenciaDias ?? 30,
            aplicarIvaDefault: doc?.preferencias?.aplicarIvaDefault ?? true,
          },
        },
        { emitEvent: false },
      );
    });
  }

  protected toggleIvaDefault(): void {
    const control = this.ajustesForm.controls.preferencias.controls.aplicarIvaDefault;
    control.setValue(!control.value);
    control.markAsDirty();
  }

  protected onDescartar(): void {
    const usuario = this.authState.usuario();
    const doc = this.usuarioDoc();
    this.ajustesForm.reset({
      nombre: doc?.nombre ?? usuario?.nombre ?? '',
      idioma: doc?.idioma ?? 'Español (México)',
      zonaHoraria: doc?.zonaHoraria ?? 'Ciudad de México (UTC-6)',
      negocio: {
        nombreComercial: doc?.negocio?.nombreComercial ?? '',
        correoContacto: doc?.negocio?.correoContacto ?? usuario?.correo ?? '',
        rfc: doc?.negocio?.rfc ?? '',
        telefono: doc?.negocio?.telefono ?? '',
      },
      preferencias: {
        moneda: doc?.preferencias?.moneda ?? 'MXN',
        vigenciaDias: doc?.preferencias?.vigenciaDias ?? 30,
        aplicarIvaDefault: doc?.preferencias?.aplicarIvaDefault ?? true,
      },
    });
    this.ajustesForm.markAsPristine();
    this.errorPerfil.set(null);
  }

  protected async onGuardarCambios(): Promise<void> {
    if (this.ajustesForm.invalid) {
      this.ajustesForm.markAllAsTouched();
      return;
    }

    const usuario = this.authState.usuario();
    if (!usuario) {
      return;
    }

    this.guardandoPerfil.set(true);
    this.errorPerfil.set(null);

    try {
      const valores = this.ajustesForm.getRawValue();
      const nombreLimpio = valores.nombre.trim();

      const okAuth = await this.authState.actualizarNombre(nombreLimpio);
      if (!okAuth) {
        this.errorPerfil.set(this.authState.error() ?? 'No se pudo actualizar el perfil.');
        return;
      }

      if (this.usuarioRepo) {
        await this.usuarioRepo.actualizarPerfil(usuario.uid, {
          nombre: nombreLimpio,
          idioma: valores.idioma,
          zonaHoraria: valores.zonaHoraria,
          temaPreferido: this.themeService.modoOscuro() ? 'oscuro' : 'claro',
          negocio: {
            nombreComercial: valores.negocio.nombreComercial.trim(),
            correoContacto: valores.negocio.correoContacto.trim(),
            rfc: valores.negocio.rfc.trim().toUpperCase(),
            telefono: valores.negocio.telefono.trim(),
          },
          preferencias: {
            moneda: valores.preferencias.moneda,
            vigenciaDias: Number(valores.preferencias.vigenciaDias) || 30,
            aplicarIvaDefault: valores.preferencias.aplicarIvaDefault,
          },
        });
      }

      this.ajustesForm.markAsPristine();
      if (this.notificacionesActivas()) {
        this.notificador.notificar('Perfil actualizado', 'Tus ajustes se guardaron correctamente.');
      } else {
        this.toastService.mostrar(
          'Perfil actualizado',
          'Tus ajustes se guardaron correctamente.',
          'exito',
        );
      }
    } catch (error) {
      const detalle = error instanceof Error ? error.message : String(error);
      if (detalle.includes('permission-denied') || detalle.includes('insufficient permissions')) {
        this.errorPerfil.set(
          'Faltan permisos en Cloud Firestore para la colección "usuarios". Actualiza las reglas en Firebase Console.',
        );
      } else {
        this.errorPerfil.set('Ocurrió un error al guardar tus ajustes. Intenta nuevamente.');
      }
    } finally {
      this.guardandoPerfil.set(false);
    }
  }

  protected async onCambiarTema(oscuro: boolean): Promise<void> {
    this.themeService.establecerModoOscuro(oscuro);
    const uid = this.authState.usuario()?.uid;
    if (uid && this.usuarioRepo) {
      await this.usuarioRepo
        .actualizarPerfil(uid, { temaPreferido: oscuro ? 'oscuro' : 'claro' })
        .catch(() => undefined);
    }
  }

  protected async onInstalarApp(): Promise<void> {
    await this.pwaInstall.promptInstall();
  }

  protected async onActivarNotificaciones(): Promise<void> {
    await this.notificacionEstado.alternar();
  }

  protected onCambiarTimeoutInactividad(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (!select) {
      return;
    }
    this.sessionTimeout.establecerMinutosInactividad(Number(select.value));
  }

  protected async onCerrarSesion(): Promise<void> {
    await this.authState.cerrarSesion();
    await this.router.navigate(['/login']);
  }
}
