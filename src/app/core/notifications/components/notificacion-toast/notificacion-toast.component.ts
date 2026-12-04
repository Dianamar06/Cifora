import { animate, style, transition, trigger } from '@angular/animations';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificacionToastService } from '../../services/notificacion-toast.service';

@Component({
  selector: 'app-notificacion-toast',
  templateUrl: './notificacion-toast.component.html',
  animations: [
    trigger('toastEmergente', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(24px) scale(0.94)' }),
        animate(
          '320ms cubic-bezier(0.22, 1, 0.36, 1)',
          style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
        ),
      ]),
      transition(':leave', [
        animate(
          '220ms ease-in',
          style({ opacity: 0, transform: 'translateY(14px) scale(0.96)' }),
        ),
      ]),
    ]),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificacionToastComponent {
  protected readonly toastService = inject(NotificacionToastService);
}
