import {
  animate,
  group,
  keyframes,
  query,
  stagger,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';

export const splashFadeOutAnimation = trigger('splashFadeOut', [
  transition(':leave', [
    animate(
      '520ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 0, transform: 'scale(1.05)' }),
    ),
  ]),
]);

export const routeTransitionAnimation = trigger('routeTransition', [
  transition('* <=> *', [
    query(
      ':enter',
      [
        style({ opacity: 0, transform: 'translateY(22px) scale(0.985)' }),
        animate(
          '480ms cubic-bezier(0.22, 1, 0.36, 1)',
          style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
        ),
      ],
      { optional: true },
    ),
  ]),
]);

export const pageEnterAnimation = trigger('pageEnter', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(24px)' }),
    animate(
      '500ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateY(0)' }),
    ),
  ]),
]);

export const staggerCardsAnimation = trigger('staggerCards', [
  transition(':enter', [
    query(
      '.anim-card',
      [
        style({ opacity: 0, transform: 'translateY(28px) scale(0.97)' }),
        stagger('115ms', [
          animate(
            '520ms cubic-bezier(0.22, 1, 0.36, 1)',
            style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
          ),
        ]),
      ],
      { optional: true },
    ),
  ]),
]);

export const loginEnterAnimation = trigger('loginEnter', [
  transition(':enter', [
    group([
      query(
        '.anim-login',
        [
          style({ opacity: 0, transform: 'translateY(28px) scale(0.97)' }),
          stagger('120ms', [
            animate(
              '540ms cubic-bezier(0.22, 1, 0.36, 1)',
              style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
            ),
          ]),
        ],
        { optional: true },
      ),
    ]),
  ]),
]);

export const authTabTransitionAnimation = trigger('authTabTransition', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateX(14px) scale(0.98)' }),
    animate(
      '340ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateX(0) scale(1)' }),
    ),
  ]),
]);

export const filaConceptoAnimation = trigger('filaConcepto', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(-14px) scale(0.98)', backgroundColor: 'rgba(217, 119, 6, 0.16)' }),
    animate('420ms cubic-bezier(0.22, 1, 0.36, 1)', style({ opacity: 1, transform: 'translateY(0) scale(1)', backgroundColor: 'transparent' })),
  ]),
  transition(':leave', [
    animate(
      '420ms cubic-bezier(0.22, 1, 0.36, 1)',
      keyframes([
        style({ opacity: 1, transform: 'translateX(0)', backgroundColor: 'rgba(185, 28, 28, 0.14)', offset: 0 }),
        style({ opacity: 0.8, transform: 'translateX(72px)', backgroundColor: 'rgba(185, 28, 28, 0.2)', offset: 0.4 }),
        style({ opacity: 0, transform: 'translateX(160px)', offset: 1 }),
      ]),
    ),
  ]),
]);

export const filaHistorialAnimation = trigger('filaHistorial', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(16px) scale(0.98)' }),
    animate(
      '360ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
    ),
  ]),
  transition(':leave', [
    style({ overflow: 'hidden' }),
    animate(
      '420ms cubic-bezier(0.22, 1, 0.36, 1)',
      keyframes([
        style({ opacity: 1, transform: 'translateX(0)', offset: 0 }),
        style({ opacity: 0.75, transform: 'translateX(90px)', offset: 0.4 }),
        style({ opacity: 0, transform: 'translateX(100%)', height: 0, marginTop: 0, marginBottom: 0, offset: 1 }),
      ]),
    ),
  ]),
]);

export const tirarCotizacionAnimation = trigger('tirarCotizacion', [
  state(
    'idle',
    style({
      transform: 'translateY(0) scale(1) rotate(0deg)',
      opacity: 1,
    }),
  ),
  state(
    'tirando',
    style({
      transform: 'translateY(45px) scale(0.35) rotate(-14deg)',
      opacity: 0,
      height: 0,
      marginTop: 0,
      marginBottom: 0,
      overflow: 'hidden',
    }),
  ),
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(14px) scale(0.98)' }),
    animate(
      '320ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
    ),
  ]),
  transition('idle => tirando', [
    style({ overflow: 'hidden', transformOrigin: 'center bottom' }),
    animate(
      '140ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({
        transform: 'scale(0.85) rotate(-6deg)',
        borderColor: '#B91C1C',
        boxShadow: '0 0 0 2px rgba(185, 28, 28, 0.35)',
      }),
    ),
    animate(
      '260ms cubic-bezier(0.55, 0.085, 0.68, 0.53)',
      style({
        transform: 'translateY(45px) scale(0.35) rotate(-14deg)',
        opacity: 0,
        height: 0,
        marginTop: 0,
        marginBottom: 0,
      }),
    ),
  ]),
]);

export const reutilizarTarjetaAnimation = trigger('reutilizarTarjeta', [
  state('idle', style({ transform: 'translateY(0) scale(1)' })),
  state('reutilizando', style({ transform: 'translateY(0) scale(1)' })),
  transition('idle => reutilizando', [
    animate(
      '420ms cubic-bezier(0.22, 1, 0.36, 1)',
      keyframes([
        style({ transform: 'translateY(0) scale(1)', offset: 0 }),
        style({
          transform: 'translateY(-4px) scale(1.03)',
          borderColor: '#0D9488',
          boxShadow: '0 10px 24px -10px rgba(13, 148, 136, 0.4)',
          offset: 0.38,
        }),
        style({
          transform: 'translateY(-16px) scale(0.98)',
          borderColor: '#0D9488',
          offset: 0.72,
        }),
        style({ transform: 'translateY(0) scale(1)', offset: 1 }),
      ]),
    ),
  ]),
]);

export const reutilizarEnEditorAnimation = trigger('reutilizarEnEditor', [
  transition(':increment', [
    group([
      animate(
        '600ms cubic-bezier(0.22, 1, 0.36, 1)',
        keyframes([
          style({
            borderColor: '#0D9488',
            boxShadow: '0 0 0 2px rgba(13, 148, 136, 0.55), 0 12px 28px -12px rgba(13, 148, 136, 0.35)',
            offset: 0.2,
          }),
          style({
            borderColor: '#0D9488',
            boxShadow: '0 0 0 1px rgba(13, 148, 136, 0.28)',
            offset: 0.7,
          }),
          style({
            borderColor: '*',
            boxShadow: 'none',
            offset: 1,
          }),
        ]),
      ),
      query(
        '.concepto-row',
        [
          style({ opacity: 0, transform: 'translateY(-10px)' }),
          stagger('65ms', [
            animate(
              '320ms cubic-bezier(0.22, 1, 0.36, 1)',
              style({ opacity: 1, transform: 'translateY(0)' }),
            ),
          ]),
        ],
        { optional: true },
      ),
    ]),
  ]),
]);

export const badgeReutilizacionAnimation = trigger('badgeReutilizacion', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(-8px) scale(0.96)' }),
    animate(
      '260ms cubic-bezier(0.22, 1, 0.36, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
    ),
  ]),
  transition(':leave', [
    animate(
      '240ms ease-in',
      style({ opacity: 0, transform: 'translateY(-6px) scale(0.96)' }),
    ),
  ]),
]);

export const totalNetoPulseAnimation = trigger('totalNetoPulse', [
  transition('* => *', [
    animate(
      '440ms cubic-bezier(0.22, 1, 0.36, 1)',
      keyframes([
        style({ transform: 'scale(1)', offset: 0 }),
        style({ transform: 'scale(1.09)', color: '#D97706', offset: 0.4 }),
        style({ transform: 'scale(1)', offset: 1 }),
      ]),
    ),
  ]),
]);
