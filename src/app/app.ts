import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChildrenOutletContexts, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import {
  routeTransitionAnimation,
  splashFadeOutAnimation,
} from './core/animations/cotizador.animations';
import { SplashComponent } from './core/auth/components/splash/splash.component';
import { AuthStateService } from './core/auth/services/auth-state.service';
import { NotificacionToastComponent } from './core/notifications/components/notificacion-toast/notificacion-toast.component';
import { SessionTimeoutModalComponent } from './core/auth/components/session-timeout-modal/session-timeout-modal.component';
import { SessionTimeoutService } from './core/auth/services/session-timeout.service';
import { ThemeService } from './core/theme/services/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SplashComponent, NotificacionToastComponent, SessionTimeoutModalComponent],
  templateUrl: './app.html',
  animations: [splashFadeOutAnimation, routeTransitionAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly authState = inject(AuthStateService);
  private readonly themeService = inject(ThemeService);
  private readonly sessionTimeout = inject(SessionTimeoutService);
  private readonly contexts = inject(ChildrenOutletContexts);
  private readonly swUpdate = inject(SwUpdate, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    if (this.swUpdate?.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(
          filter((event) => event.type === 'VERSION_READY'),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe(async () => {
          await this.swUpdate?.activateUpdate();
          document.location.reload();
        });

      void this.swUpdate.checkForUpdate().catch(() => undefined);
    }
  }

  /** Permanece visible hasta que Firebase Auth resuelve su estado inicial. */
  protected readonly mostrarSplash = computed(() => {
    void this.themeService.modoOscuro();
    return this.authState.usuario() === undefined;
  });

  protected getRouteAnimationData(): string {
    return this.contexts.getContext('primary')?.route?.snapshot?.routeConfig?.path ?? 'root';
  }
}
