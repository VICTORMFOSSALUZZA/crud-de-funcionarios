import { HttpErrorResponse } from '@angular/common/http';
import { fieldErrorsFrom } from './field-errors-from-response';

describe('fieldErrorsFrom', () => {
  it('extrai a lista errors do problem+json de um 400', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { status: 400, errors: [{ field: 'name', message: 'Nome inválido' }] },
    });

    expect(fieldErrorsFrom(error)).toEqual([{ field: 'name', message: 'Nome inválido' }]);
  });

  it('ignora entradas com campo desconhecido ou formato inesperado', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { errors: [{ field: 'salary', message: 'x' }, { field: 'name' }, 'texto'] },
    });

    expect(fieldErrorsFrom(error)).toEqual([]);
  });

  it.each([
    new HttpErrorResponse({ status: 500, error: { errors: [{ field: 'name', message: 'x' }] } }),
    new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }),
    new Error('qualquer coisa'),
    undefined,
  ])('devolve lista vazia quando não é um 400 de validação', (error) => {
    expect(fieldErrorsFrom(error)).toEqual([]);
  });
});
