import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { totalNetoPulseAnimation } from '../../../../core/animations/cotizador.animations';
import { DesgloseTotales, TasaIva } from '../../models/desglose-totales.model';

@Component({
  selector: 'app-resumen-totales',
  imports: [CurrencyPipe],
  templateUrl: './resumen-totales.component.html',
  animations: [totalNetoPulseAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenTotalesComponent {
  readonly totales = input.required<DesgloseTotales>();
  readonly tasaIva = input.required<TasaIva>();
  readonly cantidadConceptos = input<number>(1);
  readonly exportando = input<boolean>(false);
  readonly guardando = input<boolean>(false);

  readonly tasaIvaChange = output<TasaIva>();
  readonly guardarCotizacion = output<void>();
  readonly descargarPdf = output<void>();
  readonly limpiarCotizacion = output<void>();

  protected toggleIva(): void {
    const siguiente: TasaIva = this.tasaIva() === 0.16 ? 0 : 0.16;
    this.tasaIvaChange.emit(siguiente);
  }
}
