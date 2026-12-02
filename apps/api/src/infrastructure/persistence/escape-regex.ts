/**
 * Escapa os metacaracteres de expressão regular para a entrada do usuário valer como texto
 * literal num filtro `$regex` do MongoDB, sem injeção de padrões.
 */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
