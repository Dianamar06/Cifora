import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PwaInstallService } from './pwa-install.service';

describe('PwaInstallService', () => {
  let service: PwaInstallService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PwaInstallService);
  });

  it('debería iniciar con canInstall en false', () => {
    expect(service.canInstall()).toBe(false);
  });

  it('debería capturar beforeinstallprompt, activar canInstall y disparar promptInstall', async () => {
    const promptMock = vi.fn(async () => undefined);
    const evento = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      platforms: string[];
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
      prompt: () => Promise<void>;
    };
    Object.defineProperty(evento, 'platforms', { value: ['web'] });
    Object.defineProperty(evento, 'userChoice', {
      value: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });
    Object.defineProperty(evento, 'prompt', { value: promptMock });

    window.dispatchEvent(evento);

    expect(evento.defaultPrevented).toBe(true);
    expect(service.canInstall()).toBe(true);

    const aceptada = await service.promptInstall();
    expect(aceptada).toBe(true);
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(service.canInstall()).toBe(false);
  });

  it('debería ocultar canInstall cuando se dispara appinstalled', () => {
    const evento = new Event('beforeinstallprompt', { cancelable: true });
    window.dispatchEvent(evento);
    expect(service.canInstall()).toBe(true);

    window.dispatchEvent(new Event('appinstalled'));
    expect(service.canInstall()).toBe(false);
  });
});
