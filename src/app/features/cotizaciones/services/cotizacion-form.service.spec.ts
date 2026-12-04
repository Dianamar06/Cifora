import { TestBed } from '@angular/core/testing';
import { CotizacionFormService } from './cotizacion-form.service';

describe('CotizacionFormService', () => {
  let service: CotizacionFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CotizacionFormService);
    service.reiniciar();
  });

  it('debería iniciar con 1 fila de concepto por defecto', () => {
    expect(service.conceptosArray.length).toBe(1);
  });

  it('debería agregar filas y evitar eliminar la última restante', () => {
    expect(service.eliminarConcepto(0)).toBe(false);
    expect(service.conceptosArray.length).toBe(1);

    service.agregarConcepto({ descripcion: 'Licencia anual', cantidad: 2, precioUnitario: 500 });
    expect(service.conceptosArray.length).toBe(2);

    expect(service.eliminarConcepto(1)).toBe(true);
    expect(service.conceptosArray.length).toBe(1);
  });

  it('debería validar los campos del cliente', () => {
    service.clienteGroup.setValue({
      razonSocial: 'Empresa Demo SA',
      rfc: 'EDE010101AAA',
      correo: 'facturacion@demo.com',
      fechaEmision: '2026-12-01',
    });

    expect(service.clienteGroup.valid).toBe(true);
  });
});
