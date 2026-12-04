import { AppEnvironment } from './environment.model';

/**
 * Configuración de entorno para desarrollo (`ng serve`).
 *
 * INSTRUCCIONES:
 * Pega aquí tus credenciales de Firebase (apiKey, authDomain, projectId,
 * storageBucket, messagingSenderId, appId) para desarrollo local.
 */
export const environment: AppEnvironment = {
  production: false,
  firebase: {
    apiKey: 'AIzaSyCpzyNGdrSz2uOOgPpFWjZweHJPAQWZaoE', // <-- Tu apiKey de Firebase
    authDomain: 'cotizador-ejecutivo.firebaseapp.com', // <-- Tu authDomain
    projectId: 'cotizador-ejecutivo', // <-- Tu projectId
    storageBucket: 'cotizador-ejecutivo.firebasestorage.app', // <-- Tu storageBucket
    messagingSenderId: '1067546727129', // <-- Tu messagingSenderId
    appId: '1:1067546727129:web:cc32d202ad265ac53da4c8', // <-- Tu appId
  },
};
