# 1. Monorepo com pacote de domínio compartilhado

Data: 2026-12-01

## Contexto

A API (Express) e a web (Angular) precisam aplicar as mesmas regras de validação e os mesmos
cálculos do funcionário. Duplicar essas regras nas duas pontas abre espaço para divergência: o
formulário aceitaria algo que a API recusa, ou o contrário. Também queremos instalar, testar e
validar tudo com um comando só na raiz.

## Decisão

Um monorepo com npm workspaces e três pacotes, todos em TypeScript `strict`:

- `packages/domain` (`@crud-funcionarios/domain`): regras e cálculos, sem dependência de framework.
- `apps/api` (`@crud-funcionarios/api`): Express, em camadas `application`, `infrastructure` e `http`.
- `apps/web` (`@crud-funcionarios/web`): Angular com componentes standalone.

API e web importam o domínio pelo nome do pacote. O pacote é consumido pela **saída compilada**:
o `exports` aponta para `dist/` (JavaScript ESM e `.d.ts`), e o script `build:domain` da raiz roda
antes de `build` e de `test`.

Alternativa descartada: expor os fontes `.ts` do domínio. Funciona no Vitest, mas o Node de produção
não executa TypeScript e o Angular não compila fontes vindos de `node_modules`; cada consumidor
precisaria de `paths` e configuração própria.

## Consequências

- Uma única fonte de verdade para as regras, com o mesmo código no navegador e no servidor.
- O mesmo artefato serve em desenvolvimento, nos testes e no build de produção, sem
  configuração específica por consumidor.
- Custo: o domínio precisa estar compilado antes de a API ou a web rodarem. `npm test` e
  `npm run build` já cuidam disso; em desenvolvimento, quem altera o domínio roda
  `npm run build:domain` (ou `npm run build -w @crud-funcionarios/domain -- --watch`).
- O domínio não pode importar nada de Angular, Express ou Mongoose; o lint e a revisão
  protegem essa fronteira.
- Imports relativos dentro do domínio levam a extensão `.js` (exigência do ESM no Node).
