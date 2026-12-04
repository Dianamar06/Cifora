import { EnvironmentInjector, Injectable, inject, runInInjectionContext } from '@angular/core';
import {
  DocumentReference,
  Firestore,
  doc,
  docData,
  getDoc,
  setDoc,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { UsuarioPerfil } from '../../auth/models/usuario-perfil.model';
import { UsuarioDocumento } from '../models/usuario-documento.model';
import {
  ActualizacionUsuarioDatos,
  UsuarioRepository,
} from '../ports/usuario-repository.port';

/**
 * Implementación concreta de UsuarioRepository en Cloud Firestore (colección `usuarios`).
 * Cada documento usa el UID de Firebase Auth como ID de documento y campo `id`.
 */
@Injectable()
export class FirestoreUsuarioRepository implements UsuarioRepository {
  private readonly firestore = inject(Firestore);
  private readonly injector = inject(EnvironmentInjector);
  private readonly coleccionNombre = 'usuarios';

  async asegurarUsuario(perfil: UsuarioPerfil): Promise<UsuarioDocumento> {
    return runInInjectionContext(this.injector, async () => {
      const docRef = doc(
        this.firestore,
        this.coleccionNombre,
        perfil.uid,
      ) as DocumentReference<UsuarioDocumento>;

      const ahora = new Date().toISOString();
      const snapshot = await getDoc(docRef);

      if (snapshot.exists()) {
        const existente = snapshot.data();
        const actualizado: UsuarioDocumento = {
          ...existente,
          id: perfil.uid,
          correo: perfil.correo,
          photoUrl: perfil.photoUrl ?? existente.photoUrl ?? null,
          nombre: existente.nombre?.trim() || perfil.nombre,
          actualizadoEn: ahora,
        };
        await setDoc(docRef, actualizado, { merge: true });
        return actualizado;
      }

      const nuevo: UsuarioDocumento = {
        id: perfil.uid,
        nombre: perfil.nombre,
        correo: perfil.correo,
        photoUrl: perfil.photoUrl,
        creadoEn: ahora,
        actualizadoEn: ahora,
      };
      await setDoc(docRef, nuevo);
      return nuevo;
    });
  }

  obtenerPorId$(id: string): Observable<UsuarioDocumento | null> {
    return runInInjectionContext(this.injector, () => {
      const docRef = doc(
        this.firestore,
        this.coleccionNombre,
        id,
      ) as DocumentReference<UsuarioDocumento>;

      return docData<UsuarioDocumento>(docRef).pipe(map((datos) => datos ?? null));
    });
  }

  async actualizarPerfil(id: string, datos: ActualizacionUsuarioDatos): Promise<void> {
    await runInInjectionContext(this.injector, async () => {
      const docRef = doc(
        this.firestore,
        this.coleccionNombre,
        id,
      ) as DocumentReference<Partial<UsuarioDocumento>>;

      await setDoc(
        docRef,
        {
          id,
          ...datos,
          actualizadoEn: new Date().toISOString(),
        },
        { merge: true },
      );
    });
  }
}
