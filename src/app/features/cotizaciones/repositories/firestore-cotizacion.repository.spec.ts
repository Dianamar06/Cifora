import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { FirestoreCotizacionRepository } from './firestore-cotizacion.repository';

describe('FirestoreCotizacionRepository', () => {
  let repository: FirestoreCotizacionRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: Firestore, useValue: {} as Firestore },
        FirestoreCotizacionRepository,
      ],
    });
    repository = TestBed.inject(FirestoreCotizacionRepository);
  });

  it('debería instanciarse correctamente con el token Firestore inyectado', () => {
    expect(repository).toBeTruthy();
  });

  it('debería rechazar guardar si no existe userId autenticado', async () => {
    await expect(
      repository.guardar({
        folio: 'COT-2026-001',
        cliente: {
          razonSocial: 'Estudio Norte',
          rfc: 'ENO210315KQ7',
          correo: 'hola@estudionorte.mx',
          fechaEmision: '2026-12-01',
        },
        conceptos: [{ descripcion: 'Servicio', cantidad: 1, precioUnitario: 1000 }],
        tasaIva: 0.16,
        totales: { subtotal: 1000, iva: 160, total: 1160 },
      }),
    ).rejects.toThrow('Debes iniciar sesión para guardar cotizaciones en Cloud Firestore.');
  });
});
