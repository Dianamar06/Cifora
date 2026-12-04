import { InjectionToken } from '@angular/core';
import { AuthProviderPort } from '../ports/auth-provider.port';

/**
 * Token de inyección para invertir la dependencia de autenticación (Principio D - SOLID).
 */
export const AUTH_PORT_TOKEN = new InjectionToken<AuthProviderPort>('AUTH_PORT_TOKEN');
