import type { EmployeeDraft } from '@crud-funcionarios/domain';

/**
 * Funcionários de exemplo para demonstração: nomes brasileiros com acento, ativos e desligados e
 * as cinco periodicidades de fechamento. A chave de idempotência do seed é nome + admissão.
 */
export const SAMPLE_EMPLOYEES: EmployeeDraft[] = [
  {
    name: 'Maria Conceição Albuquerque',
    hireDate: '2022-02-14',
    shiftStart: '08:00',
    shiftEnd: '17:00',
    closingPeriod: 'MONTHLY',
  },
  {
    name: 'João Pedro Araújo',
    hireDate: '2022-08-01',
    terminationDate: '2024-03-29',
    shiftStart: '09:00',
    shiftEnd: '18:00',
    closingPeriod: 'BIMONTHLY',
  },
  {
    name: 'Luíza Fernandes D’Ávila',
    hireDate: '2023-04-17',
    shiftStart: '07:30',
    shiftEnd: '16:30',
    closingPeriod: 'QUARTERLY',
  },
  {
    name: 'André Luís Nóbrega',
    hireDate: '2023-11-06',
    terminationDate: '2025-06-30',
    shiftStart: '13:00',
    shiftEnd: '22:00',
    closingPeriod: 'SEMIANNUAL',
  },
  {
    name: 'Beatriz Gonçalves',
    hireDate: '2024-09-02',
    shiftStart: '08:30',
    shiftEnd: '17:30',
    closingPeriod: 'ANNUAL',
  },
  {
    name: 'Érica Tavares Ribeiro',
    hireDate: '2025-05-19',
    shiftStart: '10:00',
    shiftEnd: '19:00',
    closingPeriod: 'MONTHLY',
  },
  {
    name: 'Sérgio Antônio Vasconcelos',
    hireDate: '2025-10-01',
    terminationDate: '2025-12-15',
    shiftStart: '06:00',
    shiftEnd: '15:00',
    closingPeriod: 'QUARTERLY',
  },
];
