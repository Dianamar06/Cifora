import { derivarNombreDesdeCorreo } from './firebase-auth.adapter';

describe('derivarNombreDesdeCorreo', () => {
  it('debería derivar el nombre capitalizado desde el email cuando falta displayName', () => {
    expect(derivarNombreDesdeCorreo('diana@century21.mx')).toBe('Diana');
    expect(derivarNombreDesdeCorreo('diana.hernandez@century21.mx')).toBe('Diana Hernandez');
    expect(derivarNombreDesdeCorreo('carlos_mendez-dev@empresa.com')).toBe('Carlos Mendez Dev');
  });

  it('debería devolver Usuario si el correo es nulo o vacío', () => {
    expect(derivarNombreDesdeCorreo(null)).toBe('Usuario');
    expect(derivarNombreDesdeCorreo('')).toBe('Usuario');
  });
});
