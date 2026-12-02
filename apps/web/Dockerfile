# Contexto de build: raiz do repositório (docker build -f apps/web/Dockerfile .).
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/domain/package.json packages/domain/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts

COPY tsconfig.base.json ./
COPY packages/domain packages/domain
COPY apps/web apps/web
RUN npm run build:domain && npm run build -w @crud-funcionarios/web

# Imagem sem root: o Nginx escuta na 8080 e o envsubst renderiza o template abaixo na partida.
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
# Endereço da API na rede do Compose; o Compose sobrescreve se a porta da API mudar.
ENV API_UPSTREAM=api:3000
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/web/dist/web/browser /usr/share/nginx/html
EXPOSE 8080
