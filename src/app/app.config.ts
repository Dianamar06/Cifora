import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  isDevMode,
} from '@angular/core';
import { provideFirebaseApp, FirebaseApp, initializeApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { FirebaseAuthAdapter } from './core/auth/adapters/firebase-auth.adapter';
import { AUTH_PORT_TOKEN } from './core/auth/tokens/auth-port.token';
import { SOUND_FEEDBACK_TOKEN } from './core/audio/ports/sound-feedback.port';
import { WebAudioFeedbackService } from './core/audio/services/web-audio-feedback.service';
import { NOTIFICADOR_TOKEN } from './core/notifications/ports/notificador.port';
import { BrowserNotificationService } from './core/notifications/services/browser-notification.service';
import { CompositeNotificadorService } from './core/notifications/services/composite-notificador.service';
import { USUARIO_REPO_TOKEN } from './core/user/ports/usuario-repository.port';
import { FirestoreUsuarioRepository } from './core/user/repositories/firestore-usuario.repository';
import { COTIZACION_REPO_TOKEN } from './features/cotizaciones/ports/cotizacion-repository.port';
import { FirestoreCotizacionRepository } from './features/cotizaciones/repositories/firestore-cotizacion.repository';
import { JspdfExportadorService } from './features/cotizaciones/services/jspdf-exportador.service';
import { EXPORTADOR_TOKEN } from './features/cotizaciones/tokens/exportador.token';
import { provideServiceWorker } from '@angular/service-worker';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAnimations(),
    provideRouter(routes),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth((injector) => getAuth(injector.get(FirebaseApp)), FirebaseApp),
    provideFirestore((injector) => getFirestore(injector.get(FirebaseApp)), FirebaseApp),
    { provide: LOCALE_ID, useValue: 'es-MX' },
    { provide: AUTH_PORT_TOKEN, useClass: FirebaseAuthAdapter },
    { provide: USUARIO_REPO_TOKEN, useClass: FirestoreUsuarioRepository },
    { provide: EXPORTADOR_TOKEN, useClass: JspdfExportadorService },
    { provide: COTIZACION_REPO_TOKEN, useClass: FirestoreCotizacionRepository },
    BrowserNotificationService,
    { provide: NOTIFICADOR_TOKEN, useClass: CompositeNotificadorService },
    { provide: SOUND_FEEDBACK_TOKEN, useClass: WebAudioFeedbackService },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
