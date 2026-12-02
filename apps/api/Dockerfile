# Contexto de build: raiz do repositório (docker build -f apps/api/Dockerfile .).
FROM node:24-alpine AS build
WORKDIR /app

# Manifestos primeiro: a camada de dependências só é refeita quando o package-lock muda.
COPY package.json package-lock.json ./
COPY packages/domain/package.json packages/domain/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# --ignore-scripts evita o `prepare` do husky, que não faz sentido sem .git.
RUN npm ci --ignore-scripts

COPY tsconfig.base.json ./
COPY packages/domain packages/domain
COPY apps/api apps/api
# O domínio é consumido compilado (exports apontam para dist/), então vem antes da API.
RUN npm run build:domain && npm run build -w @crud-funcionarios/api

FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/domain/package.json packages/domain/
COPY apps/api/package.json apps/api/
# A web entra só porque o npm ci valida o lockfile contra todos os workspaces.
COPY apps/web/package.json apps/web/
RUN npm ci --omit=dev --ignore-scripts -w @crud-funcionarios/api

FROM node:24-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app

COPY --from=dependencies --chown=node:node /app/node_modules node_modules
COPY --from=dependencies --chown=node:node /app/package.json package.json
COPY --from=build --chown=node:node /app/packages/domain/package.json packages/domain/package.json
COPY --from=build --chown=node:node /app/packages/domain/dist packages/domain/dist
# O health check lê apps/api/package.json em tempo de execução (versão exibida em /api/health).
COPY --from=build --chown=node:node /app/apps/api/package.json apps/api/package.json
COPY --from=build --chown=node:node /app/apps/api/dist apps/api/dist

WORKDIR /app/apps/api
USER node
EXPOSE 3000
# node como PID 1: a API trata SIGTERM/SIGINT e encerra o servidor sozinha.
CMD ["node", "dist/main.js"]
