/** Texto do valor recebido, sem espaços nas pontas; `null`, `undefined` e vazio viram `''`. */
export function receivedText(value: unknown): string {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

/** Indica se o valor deve ser tratado como não informado. */
export function isBlank(value: unknown): boolean {
  return receivedText(value) === '';
}

/** Cita o valor recebido numa mensagem: `"abc"` ou `vazio`. */
export function quoteReceived(value: unknown): string {
  const text = receivedText(value);
  return text === '' ? 'vazio' : `"${text}"`;
}
