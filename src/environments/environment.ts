import { AppEnvironment } from './environment.model';

/**
 * Configuración de entorno para producción (Firebase Authentication + Cloud Firestore).
 *
 * INSTRUCCIONES:
 * Reemplaza los valores de `firebase` con las credenciales de tu proyecto en
 * https://console.firebase.google.com/ (Configuración del proyecto -> Tus apps -> SDK Web).
 */
export type { AppEnvironment, FirebaseConfig } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  firebase: {
    apiKey: 'AIzaSyCpzyNGdrSz2uOOgPpFWjZweHJPAQWZaoE', // <-- Tu apiKey de Firebase
    authDomain: 'cotizador-ejecutivo.firebaseapp.com', // <-- Tu authDomain
    projectId: 'cotizador-ejecutivo', // <-- Tu projectId
    storageBucket: 'cotizador-ejecutivo.firebasestorage.app', // <-- Tu storageBucket
    messagingSenderId: '1067546727129', // <-- Tu messagingSenderId
    appId: '1:1067546727129:web:cc32d202ad265ac53da4c8', // <-- Tu appId
  },
};
