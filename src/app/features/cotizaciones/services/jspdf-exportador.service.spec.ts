import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CotizacionCompleta } from '../models/cotizacion-completa.model';
import { JspdfExportadorService } from './jspdf-exportador.service';

const mockSave = vi.fn<(filename: string) => void>();

vi.mock('jspdf', () => ({
  jsPDF: class MockJsPdf {
    internal = {
      pageSize: {
        getWidth: () => 215.9,
        getHeight: () => 279.4,
      },
    };
    setFillColor = vi.fn();
    setDrawColor = vi.fn();
    setTextColor = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    setLineWidth = vi.fn();
    setLineCap = vi.fn();
    setLineJoin = vi.fn();
    rect = vi.fn();
    roundedRect = vi.fn();
    circle = vi.fn();
    line = vi.fn();
    lines = vi.fn();
    text = vi.fn();
    splitTextToSize = vi.fn((texto: string) => [texto]);
    addPage = vi.fn();
    setPage = vi.fn();
    getNumberOfPages = vi.fn(() => 2);
    save = mockSave;
    lastAutoTable = { finalY: 140 };
  },
}));

vi.mock('jspdf-autotable', () => ({
  default: vi.fn(),
}));

describe('JspdfExportadorService', () => {
  let service: JspdfExportadorService;

  beforeEach(() => {
    mockSave.mockClear();
    TestBed.configureTestingModule({
      providers: [JspdfExportadorService],
    });
    service = TestBed.inject(JspdfExportadorService);
  });

  it('debería generar el PDF ejecutivo y guardarlo con el slug del folio y cliente', async () => {
    const cotizacion: CotizacionCompleta = {
      folio: 'COT-20261202-1015',
      cliente: {
        razonSocial: 'Tecnología Águila S.A. de C.V.',
        rfc: 'tag210101abc',
        correo: 'compras@aguila.mx',
        fechaEmision: '2026-12-02',
      },
      conceptos: [
        { descripcion: 'Diseño UX/UI y Arquitectura', cantidad: 1, precioUnitario: 18500 },
        { descripcion: 'Implementación PWA Angular', cantidad: 2, precioUnitario: 12000 },
      ],
      tasaIva: 0.16,
      totales: { subtotal: 42500, iva: 6800, total: 49300 },
      emitidoPor: {
        uid: 'u1',
        nombre: 'Diana Hernández',
        correo: 'diana@cifora.mx',
        photoUrl: null,
        proveedor: 'correo',
      },
      negocioEmisor: {
        nombreComercial: 'Estudio Norte',
        rfc: 'ENO190512XY1',
        correoContacto: 'hola@estudionorte.mx',
        telefono: '55 1234 5678',
      },
    };

    await service.exportar(cotizacion);

    expect(mockSave).toHaveBeenCalledTimes(1);
    expect(mockSave).toHaveBeenCalledWith('cot-20261202-1015-tecnologia-aguila-s-a-de-c-v.pdf');
  });
});
