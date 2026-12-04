import { ImporteConceptoPipe } from './importe-concepto.pipe';

describe('ImporteConceptoPipe', () => {
  const pipe = new ImporteConceptoPipe();

  it('debería calcular el importe sin errores de punto flotante', () => {
    expect(pipe.transform(3, 19.99)).toBe(59.97);
    expect(pipe.transform(1.5, 100)).toBe(150);
  });

  it('debería retornar 0 cuando cantidad o precio es null o undefined', () => {
    expect(pipe.transform(null, 250)).toBe(0);
    expect(pipe.transform(2, undefined)).toBe(0);
  });
});
