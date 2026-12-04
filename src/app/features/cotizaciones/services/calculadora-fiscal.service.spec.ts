import { TestBed } from '@angular/core/testing';
import { CalculadoraFiscalService } from './calculadora-fiscal.service';

describe('CalculadoraFiscalService', () => {
  let service: CalculadoraFiscalService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CalculadoraFiscalService);
  });

  it('debería evitar errores de punto flotante en 0.1 + 0.2 y 19.99 * 3', () => {
    const totales = service.calcularTotales(
      [
        { descripcion: 'A', cantidad: 1, precioUnitario: 0.1 },
        { descripcion: 'B', cantidad: 1, precioUnitario: 0.2 },
        { descripcion: 'C', cantidad: 3, precioUnitario: 19.99 },
      ],
      0.16,
    );

    expect(totales.subtotal).toBe(60.27);
    expect(totales.iva).toBe(9.64);
    expect(totales.total).toBe(69.91);
  });

  it('debería calcular IVA 0% correctamente', () => {
    const totales = service.calcularTotales(
      [{ descripcion: 'Servicio Exento', cantidad: 2, precioUnitario: 1500.5 }],
      0,
    );

    expect(totales.subtotal).toBe(3001);
    expect(totales.iva).toBe(0);
    expect(totales.total).toBe(3001);
  });

  it('debería devolver 0 ante valores negativos o inválidos', () => {
    expect(service.calcularImporteConcepto(-2, 100)).toBe(0);
    expect(service.calcularImporteConcepto(Number.NaN, 100)).toBe(0);
  });
});
