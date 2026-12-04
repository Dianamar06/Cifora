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
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
},
};
