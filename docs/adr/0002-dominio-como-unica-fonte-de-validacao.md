# 2. Domínio como única fonte de validação

Data: 2026-12-01

## Contexto

As regras do funcionário (nome sem números, demissão nunca anterior à admissão, fim do expediente
depois do início, periodicidade dentro da lista) precisam valer no formulário Angular, para dar
retorno imediato, e na API, que nunca pode confiar no cliente. Há ainda uma terceira tentação: o
Mongoose permite declarar `required`, `match` e `validate` no schema, o que criaria uma segunda
versão das mesmas regras, com mensagens e comportamento próprios.

Com a regra em três lugares, os comportamentos se afastam com o tempo: o formulário aceita o que a
API recusa, ou o banco rejeita um dado com um erro que ninguém sabe levar ao campo da tela.

## Decisão

- Toda validação do funcionário vive em `packages/domain`, atrás de um único ponto de entrada,
  `validateEmployee`, que nunca lança: devolve o funcionário normalizado ou a lista de erros
  `{ field, message }`, com mensagens em português que citam o valor recebido e o formato esperado.
- A API valida no caso de uso (`RegisterEmployee`) antes de gravar, mesmo com o formulário já
  validado, e responde 400 em `application/problem+json` com `errors` por campo.
- O formulário Angular usa validadores que apenas delegam a `validateEmployee` e mostram a mensagem
  do domínio. Erros 400 da API são mapeados para os mesmos controles.
- O Mongoose só persiste: o schema declara tipos, índices e `timestamps`, sem `required`, `match`
  ou `validate`. A conversão entre documento e entidade fica num mapper dentro do repositório.
- Moment.js é usado apenas pelo adaptador de calendário do domínio, para que a biblioteca (em modo
  de manutenção) possa ser trocada num único arquivo.

## Consequências

- Uma regra nova ou alterada é escrita e testada uma vez; web e API a herdam, com mensagens
  idênticas e o campo exato da tela apontado no erro.
- O banco aceita o que a aplicação entregar, então todo acesso precisa passar pelo caso de uso.
  Scripts ou importações futuras devem chamar `validateEmployee` também.
- Validações que dependam do banco (unicidade, por exemplo) não cabem no domínio e precisariam de
  outro mecanismo, se surgirem.
