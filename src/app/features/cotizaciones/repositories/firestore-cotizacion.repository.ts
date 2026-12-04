import { EnvironmentInjector, Injectable, inject, runInInjectionContext } from '@angular/core';
import {
  CollectionReference,
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  query,
  setDoc,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { CotizacionCompleta } from '../models/cotizacion-completa.model';
import { CotizacionRepository } from '../ports/cotizacion-repository.port';

/**
 * Implementación concreta de CotizacionRepository en Cloud Firestore (@angular/fire/firestore).
 * Almacena cada documento con su propio `id` y el `userId` del propietario.
 */
@Injectable()
export class FirestoreCotizacionRepository implements CotizacionRepository {
  private readonly firestore = inject(Firestore);
  private readonly injector = inject(EnvironmentInjector);
  private readonly coleccionNombre = 'cotizaciones';

  async guardar(cotizacion: CotizacionCompleta): Promise<string> {
    const userId = cotizacion.userId ?? cotizacion.emitidoPor?.uid;
    if (!userId) {
      throw new Error('Debes iniciar sesión para guardar cotizaciones en Cloud Firestore.');
    }

    return runInInjectionContext(this.injector, async () => {
      const coleccionRef = collection(
        this.firestore,
        this.coleccionNombre,
      ) as CollectionReference<CotizacionCompleta>;

      const docRef = doc(coleccionRef);
      const documento: CotizacionCompleta = {
        id: docRef.id,
        folio: cotizacion.folio,
        userId,
        creadoEn: cotizacion.creadoEn ?? new Date().toISOString(),
        cliente: { ...cotizacion.cliente },
        conceptos: cotizacion.conceptos.map((item) => ({ ...item })),
        tasaIva: cotizacion.tasaIva,
        totales: { ...cotizacion.totales },
        ...(cotizacion.emitidoPor ? { emitidoPor: { ...cotizacion.emitidoPor } } : {}),
      };

      await setDoc(docRef, documento);
      return docRef.id;
    });
  }

  obtenerPorUsuario(userId: string): Observable<CotizacionCompleta[]> {
    return runInInjectionContext(this.injector, () => {
      const coleccionRef = collection(
        this.firestore,
        this.coleccionNombre,
      ) as CollectionReference<CotizacionCompleta>;
      const consulta = query(coleccionRef, where('userId', '==', userId));

      return collectionData<CotizacionCompleta, 'id'>(consulta, { idField: 'id' }).pipe(
        map((cotizaciones) =>
          [...cotizaciones].sort((a, b) => (b.creadoEn ?? '').localeCompare(a.creadoEn ?? '')),
        ),
      );
    });
  }

  async moverAPapelera(id: string): Promise<void> {
    await runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, this.coleccionNombre, id);
      await updateDoc(docRef, { eliminadaEn: new Date().toISOString() });
    });
  }

  async restaurar(id: string): Promise<void> {
    await runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, this.coleccionNombre, id);
      await updateDoc(docRef, { eliminadaEn: null });
    });
  }

  async eliminar(id: string): Promise<void> {
    await runInInjectionContext(this.injector, async () => {
      const docRef = doc(this.firestore, this.coleccionNombre, id);
      await deleteDoc(docRef);
    });
  }
}
