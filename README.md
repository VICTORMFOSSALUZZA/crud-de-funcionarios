# CRUD de Funcionários

Aplicação web para cadastrar, consultar, editar, listar e excluir funcionários, com validação no
formulário e na API e cálculo automático de dias trabalhados e horas por dia.

**Stack:** Node.js 24, Express, MongoDB (Mongoose), Moment.js, Angular, Bootstrap, tudo em
TypeScript.

## Como rodar

### Com Docker (recomendado)

Só é preciso ter Docker com o Compose. Na raiz do projeto:

```bash
docker compose up --build
```

Quando os serviços subirem, abra **http://localhost:8080**.

O Compose sobe o MongoDB, cria o usuário administrador e alguns funcionários de exemplo e então sobe
a API e a interface. Para parar: `docker compose down` (com `--volumes` apaga também os dados).

### Login

| Usuário | Senha           |
| ------- | --------------- |
| `admin` | `admin-dev-123` |

Esse usuário é criado automaticamente na primeira subida. Não há cadastro de usuários: o acesso é só
pelo administrador. As credenciais vêm de `ADMIN_USERNAME` e `ADMIN_PASSWORD` no `.env.example` e
podem ser trocadas copiando o arquivo para `.env` antes do `docker compose up`.

### Sem Docker

Precisa de Node.js 24 e de um MongoDB acessível (local ou Atlas).

```bash
npm install
cp apps/api/.env.example apps/api/.env   # ajuste MONGODB_URI, JWT_SECRET e a senha do admin
npm run seed                             # cria o administrador e funcionários de exemplo
npm run dev:api                          # API em http://localhost:3000
npm run dev:web                          # em outro terminal: http://localhost:4200
```

O login é o usuário e a senha definidos em `ADMIN_USERNAME` e `ADMIN_PASSWORD` no `apps/api/.env`.

### Conexão com o MongoDB

A conexão é configurada só pela variável `MONGODB_URI`; nenhuma credencial fica no código ou no
repositório. Os arquivos `.env.example` documentam todas as variáveis sem valores sensíveis, e os
`.env` reais são ignorados pelo git. Para usar o Atlas, basta informar a URI `mongodb+srv://...` no
`.env`.

## O que a aplicação faz

- Cadastro, edição e exclusão com **modal de confirmação** mostrando os dados antes de gravar.
- **Dias trabalhados** (dias corridos entre admissão e demissão, contando os dois dias) e **horas por
  dia** (ex.: `8h 30min`) calculados enquanto o formulário é preenchido.
- **Listagem** ordenada pela data de admissão, da mais antiga para a mais recente, com paginação e
  filtros por nome, situação (ativo ou desligado) e periodicidade.
- **Validações** iguais na tela e na API: nome sem números, admissão não posterior à demissão, fim do
  expediente depois do início e periodicidade entre Mensal, Bimestral, Trimestral, Semestral e Anual.
- **Login com JWT**: todas as rotas de funcionário exigem token.
- **Exclusão lógica** com registro de quem criou, alterou e excluiu cada funcionário.

A documentação da API (Swagger) fica em http://localhost:8080/api/docs no Docker ou em
http://localhost:3000/api/docs sem Docker.

## Decisões técnicas

- **Monorepo com pacote de domínio compartilhado.** As regras de validação e os cálculos ficam em
  `packages/domain` e são usados pela API e pelo Angular, então as duas pontas validam do mesmo jeito
  ([ADR 0001](docs/adr/0001-monorepo-com-pacote-de-dominio.md),
  [ADR 0002](docs/adr/0002-dominio-como-unica-fonte-de-validacao.md)).
- **Camadas na API.** Rotas e controllers chamam casos de uso, que dependem de interfaces
  (repositório, hash de senha, token, relógio). Mongoose, bcrypt e JWT ficam em adaptadores, o que
  permite testar os casos de uso com fakes em memória.
- **Moment.js isolado.** A biblioteca está em modo de manutenção, mas era exigida pelo desafio; por
  isso só um arquivo do domínio a importa, e trocá-la depois é mexer em um lugar só.
- **Datas sem fuso.** Datas trafegam e são gravadas como `YYYY-MM-DD` e horas como `HH:mm`, para que a
  data de admissão nunca mude por causa do fuso do servidor ou do navegador.
- **Exclusão lógica.** Excluir marca a data e o autor em vez de apagar o documento, preservando o
  histórico ([ADR 0003](docs/adr/0003-exclusao-logica.md)).
- **Token no `sessionStorage`.** Some ao fechar a aba e evita CSRF; a troca por cookie `HttpOnly` com
  refresh token ficou como evolução.

## Estrutura

```text
apps/api          API Express (casos de uso, repositórios, rotas)
apps/web          interface Angular
packages/domain   regras de negócio e cálculos compartilhados
e2e               testes de ponta a ponta (Playwright)
docs/adr          registros das decisões de arquitetura
```

## Testes

```bash
npm test        # domínio, API e interface
npm run lint
npm run build
```

Os testes da API usam um MongoDB em memória, então não precisam de banco instalado. Os testes de
ponta a ponta rodam contra a aplicação no Docker: `npx playwright install chromium` e depois
`npm run e2e`.

## Próximos passos

- Mensagem de erro mais clara quando o MongoDB está fora do ar na subida da API.
- Controle de concorrência na edição, para avisar quando outra pessoa alterou o mesmo registro.
- Refresh token e cookie `HttpOnly` no lugar do `sessionStorage`.
- Testes de ponta a ponta também para edição e exclusão.
