import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { WebAudioFeedbackService } from './web-audio-feedback.service';

interface LlamadaOscilador {
  type: OscillatorType;
  frecuencia: number;
  volumenMaximo: number;
}

describe('WebAudioFeedbackService', () => {
  let service: WebAudioFeedbackService;
  let osciladores: LlamadaOscilador[];
  let resumeSpy: ReturnType<typeof vi.fn<() => Promise<void>>>;
  let originalAudioContext: typeof AudioContext | undefined;

  beforeEach(() => {
    osciladores = [];
    resumeSpy = vi.fn<() => Promise<void>>(async () => undefined);
    originalAudioContext = (window as Window & { AudioContext?: typeof AudioContext }).AudioContext;

    class MockAudioContext {
      state: AudioContextState = 'suspended';
      currentTime = 1;
      destination = {} as AudioDestinationNode;

      resume = async (): Promise<void> => {
        await resumeSpy();
        this.state = 'running';
      };

      createOscillator(): OscillatorNode {
        const registro: LlamadaOscilador = {
          type: 'sine',
          frecuencia: 0,
          volumenMaximo: 0,
        };
        osciladores.push(registro);

        return {
          get type() {
            return registro.type;
          },
          set type(val: OscillatorType) {
            registro.type = val;
          },
          frequency: {
            setValueAtTime: (freq: number) => {
              registro.frecuencia = freq;
            },
          },
          connect: () => undefined,
          start: () => undefined,
          stop: () => undefined,
        } as unknown as OscillatorNode;
      }

      createGain(): GainNode {
        const ultimo = osciladores[osciladores.length - 1];
        return {
          gain: {
            setValueAtTime: () => undefined,
            linearRampToValueAtTime: (val: number) => {
              if (ultimo) {
                ultimo.volumenMaximo = val;
              }
            },
            exponentialRampToValueAtTime: () => undefined,
          },
          connect: () => undefined,
        } as unknown as GainNode;
      }
    }

    (window as Window & { AudioContext?: unknown }).AudioContext = MockAudioContext;

    TestBed.configureTestingModule({
      providers: [WebAudioFeedbackService],
    });
    service = TestBed.inject(WebAudioFeedbackService);
  });

  afterEach(() => {
    (window as Window & { AudioContext?: typeof AudioContext }).AudioContext = originalAudioContext;
  });

  const vaciarMicrotareas = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  };

  it('debería reanudar AudioContext suspendido y emitir acorde ascendente en playNotificationOn', async () => {
    service.playNotificationOn();
    await vaciarMicrotareas();

    expect(resumeSpy).toHaveBeenCalledTimes(1);
    expect(osciladores.map((o) => o.frecuencia)).toEqual([523.25, 659.25]);
    expect(osciladores.every((o) => o.type === 'sine' && o.volumenMaximo === 0.24)).toBe(true);
  });

  it('debería emitir tono descendente discreto en playNotificationOff', async () => {
    service.playNotificationOff();
    await vaciarMicrotareas();

    expect(osciladores.map((o) => o.frecuencia)).toEqual([587.33, 440]);
    expect(osciladores.every((o) => o.type === 'sine' && o.volumenMaximo === 0.2)).toBe(true);
  });

  it('debería emitir timbre armónico de 3 notas en playQuoteGenerated', async () => {
    service.playQuoteGenerated();
    await vaciarMicrotareas();

    expect(osciladores.map((o) => o.frecuencia)).toEqual([523.25, 659.25, 783.99]);
    expect(osciladores.every((o) => o.type === 'sine' && o.volumenMaximo === 0.24)).toBe(true);
  });
});
