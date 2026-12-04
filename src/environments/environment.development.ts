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
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
},
};
