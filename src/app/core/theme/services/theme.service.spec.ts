import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;
  let doc: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    doc = TestBed.inject(DOCUMENT);
    doc.documentElement.classList.remove('dark');
    service = TestBed.inject(ThemeService);
  });

  it('debería alternar entre modo claro y modo oscuro aplicando la clase .dark en html', () => {
    service.establecerModoOscuro(false);
    TestBed.flushEffects();
    expect(doc.documentElement.classList.contains('dark')).toBe(false);

    service.alternar();
    TestBed.flushEffects();
    expect(service.modoOscuro()).toBe(true);
    expect(doc.documentElement.classList.contains('dark')).toBe(true);
  });
});
