import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BrowserNotificationService } from './browser-notification.service';

describe('BrowserNotificationService', () => {
  let service: BrowserNotificationService;
  const originalNotification = globalThis.Notification;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BrowserNotificationService],
    });
    service = TestBed.inject(BrowserNotificationService);
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'Notification', {
      value: originalNotification,
      configurable: true,
      writable: true,
    });
    vi.restoreAllMocks();
  });

  it('debería solicitar permiso y retornar true si es concedido', async () => {
    const requestPermission = vi.fn(async () => 'granted' as NotificationPermission);
    const MockNotification = vi.fn();
    Object.assign(MockNotification, {
      permission: 'default' as NotificationPermission,
      requestPermission,
    });

    Object.defineProperty(globalThis, 'Notification', {
      value: MockNotification,
      configurable: true,
      writable: true,
    });

    const concedido = await service.solicitarPermiso();
    expect(concedido).toBe(true);
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it('debería no lanzar error al notificar cuando el permiso es denied', () => {
    const MockNotification = vi.fn();
    Object.assign(MockNotification, {
      permission: 'denied' as NotificationPermission,
      requestPermission: vi.fn(async () => 'denied' as NotificationPermission),
    });

    Object.defineProperty(globalThis, 'Notification', {
      value: MockNotification,
      configurable: true,
      writable: true,
    });

    expect(() => service.notificar('Prueba', 'Cuerpo')).not.toThrow();
    expect(MockNotification).not.toHaveBeenCalled();
  });
});
