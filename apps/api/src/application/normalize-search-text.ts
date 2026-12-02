/**
 * Forma de comparação para buscas por nome: minúsculas e sem acentos. É a mesma regra no
 * repositório em memória e no MongoDB, para o filtro por nome se comportar igual nos dois.
 *
 * @example
 * normalizeSearchText('João Conceição'); // 'joao conceicao'
 */
export function normalizeSearchText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
