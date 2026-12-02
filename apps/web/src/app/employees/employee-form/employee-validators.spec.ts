import { FormControl, FormGroup } from '@angular/forms';
import { domainFieldValidator } from './employee-validators';

function buildGroup(): FormGroup {
  return new FormGroup({
    name: new FormControl('', domainFieldValidator('name')),
    hireDate: new FormControl('2026-01-10', domainFieldValidator('hireDate')),
    terminationDate: new FormControl('', domainFieldValidator('terminationDate')),
    shiftStart: new FormControl('08:00', domainFieldValidator('shiftStart')),
    shiftEnd: new FormControl('', domainFieldValidator('shiftEnd')),
    closingPeriod: new FormControl('', domainFieldValidator('closingPeriod')),
  });
}

describe('domainFieldValidator', () => {
  it('devolve a mensagem do domínio no erro "domain" do próprio campo', () => {
    const group = buildGroup();

    group.controls['name'].setValue('Ana 2');

    expect(group.controls['name'].errors).toEqual({
      domain: 'Nome "Ana 2" inválido: esperado letras, espaços, apóstrofo e hífen, sem números',
    });
  });

  it('não acusa erro de outro campo no campo validado', () => {
    const group = buildGroup();

    group.controls['name'].setValue('Ana');

    expect(group.controls['name'].errors).toBeNull();
  });

  it('valida a demissão contra a admissão do mesmo grupo', () => {
    const group = buildGroup();

    group.controls['terminationDate'].setValue('2026-01-09');

    expect(group.controls['terminationDate'].errors?.['domain']).toContain(
      'anterior à data de admissão "2026-01-10"',
    );
  });

  it('valida o fim do expediente contra o início do mesmo grupo', () => {
    const group = buildGroup();

    group.controls['shiftEnd'].setValue('08:00');

    expect(group.controls['shiftEnd'].errors?.['domain']).toContain('não é posterior');
  });

  it('funciona sem grupo pai, olhando só o próprio valor', () => {
    const control = new FormControl('25:00', domainFieldValidator('shiftStart'));

    expect(control.errors?.['domain']).toContain('"25:00" inválida');
  });
});
