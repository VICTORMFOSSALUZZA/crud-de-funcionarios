/** Códigos de periodicidade de fechamento, da mais curta para a mais longa. */
export const CLOSING_PERIODS = [
  'MONTHLY',
  'BIMONTHLY',
  'QUARTERLY',
  'SEMIANNUAL',
  'ANNUAL',
] as const;

export type ClosingPeriod = (typeof CLOSING_PERIODS)[number];

const CLOSING_PERIOD_LABELS: Readonly<Record<ClosingPeriod, string>> = {
  MONTHLY: 'Mensal',
  BIMONTHLY: 'Bimestral',
  QUARTERLY: 'Trimestral',
  SEMIANNUAL: 'Semestral',
  ANNUAL: 'Anual',
};

/** Rótulo em português exibido na interface para o código de periodicidade. */
export function closingPeriodLabel(code: ClosingPeriod): string {
  return CLOSING_PERIOD_LABELS[code];
}

/** Indica se o valor recebido é um código de periodicidade conhecido. */
export function isClosingPeriod(value: unknown): value is ClosingPeriod {
  return CLOSING_PERIODS.includes(value as ClosingPeriod);
}
