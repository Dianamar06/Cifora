import { InjectionToken } from '@angular/core';

/**
 * Puerto desacoplado para retroalimentación sonora ejecutiva (SRP, OCP & DIP).
 * Permite sustituir la síntesis Web Audio por otra implementación o un stub en pruebas.
 */
export interface SoundFeedbackPort {
  playNotificationOn(): void;
  playNotificationOff(): void;
  playQuoteGenerated(): void;
}

export const SOUND_FEEDBACK_TOKEN = new InjectionToken<SoundFeedbackPort>(
  'SOUND_FEEDBACK_TOKEN',
);
