import { Injectable } from '@angular/core';
import { SoundFeedbackPort } from '../ports/sound-feedback.port';

interface NotaSintetica {
  readonly frecuenciaHz: number;
  readonly inicioSeg: number;
  readonly duracionSeg: number;
  readonly volumen: number;
}

/**
 * Implementación de SoundFeedbackPort basada exclusivamente en Web Audio API nativa
 * (sin archivos externos). Inicializa AudioContext de forma perezosa tras interacción
 * y reanuda automáticamente si el navegador lo mantiene suspendido.
 */
@Injectable()
export class WebAudioFeedbackService implements SoundFeedbackPort {
  private audioContext: AudioContext | null = null;

  /** Acorde cristalino ascendente: Do5 (523.25 Hz) -> Mi5 (659.25 Hz), ~220ms. */
  playNotificationOn(): void {
    void this.reproducirSecuencia([
      { frecuenciaHz: 523.25, inicioSeg: 0, duracionSeg: 0.12, volumen: 0.24 },
      { frecuenciaHz: 659.25, inicioSeg: 0.08, duracionSeg: 0.14, volumen: 0.24 },
    ]);
  }

  /** Tono descendente discreto: Re5 (587.33 Hz) -> La4 (440 Hz), ~180ms. */
  playNotificationOff(): void {
    void this.reproducirSecuencia([
      { frecuenciaHz: 587.33, inicioSeg: 0, duracionSeg: 0.1, volumen: 0.2 },
      { frecuenciaHz: 440, inicioSeg: 0.07, duracionSeg: 0.11, volumen: 0.2 },
    ]);
  }

  /** Timbre ejecutivo armónico de tres notas: Do5 -> Mi5 -> Sol5, ~280ms. */
  playQuoteGenerated(): void {
    void this.reproducirSecuencia([
      { frecuenciaHz: 523.25, inicioSeg: 0, duracionSeg: 0.1, volumen: 0.24 },
      { frecuenciaHz: 659.25, inicioSeg: 0.075, duracionSeg: 0.11, volumen: 0.24 },
      { frecuenciaHz: 783.99, inicioSeg: 0.15, duracionSeg: 0.13, volumen: 0.24 },
    ]);
  }

  private async reproducirSecuencia(notas: readonly NotaSintetica[]): Promise<void> {
    const ctx = await this.obtenerContextoListo();
    if (!ctx) {
      return;
    }

    const baseTime = ctx.currentTime;
    for (const nota of notas) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = baseTime + nota.inicioSeg;
      const tFin = t0 + nota.duracionSeg;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(nota.frecuenciaHz, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(nota.volumen, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, tFin);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      osc.stop(tFin + 0.01);
    }
  }

  private async obtenerContextoListo(): Promise<AudioContext | null> {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      if (!this.audioContext) {
        const win = window as Window & { webkitAudioContext?: typeof AudioContext };
        const AudioCtxCtor = window.AudioContext ?? win.webkitAudioContext;
        if (!AudioCtxCtor) {
          return null;
        }
        this.audioContext = new AudioCtxCtor();
      }

      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      return this.audioContext;
    } catch {
      return null;
    }
  }
}
