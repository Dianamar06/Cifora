import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Icono vectorial minimalista de Cifora sin fondo.
 * Hereda `currentColor` para adaptarse automáticamente a fondos claros (#1C1917)
 * o al fondo oscuro del Splash Screen (#D97706), manteniendo acentos en Ámbar.
 */
@Component({
  selector: 'app-cifora-logo',
  template: `
    <svg
      [class]="svgClass()"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M44 24V17L35 8H16C12.686 8 10 10.686 10 14V50C10 53.314 12.686 56 16 56H28"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M35 8V15C35 16.657 36.343 18 38 18H44"
        stroke="#D97706"
        stroke-width="2.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M18 25H34"
        stroke="#D97706"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M18 33H37"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M18 41H29"
        stroke="currentColor"
        stroke-opacity="0.72"
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M46 32V56"
        stroke="#D97706"
        stroke-width="2.75"
        stroke-linecap="round"
      />
      <path
        d="M52 38.5C52 36 49.4 34.5 46 34.5C42.6 34.5 40 36.1 40 38.6C40 41.4 42.8 42.6 46 43.6C49.2 44.6 52 45.8 52 48.8C52 51.5 49.4 53.2 46 53.2C42.6 53.2 40 51.6 40 49"
        stroke="#D97706"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CiforaLogoComponent {
  readonly svgClass = input<string>('w-8 h-8');
}
