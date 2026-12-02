import { Router, type RequestHandler } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { OpenApiDocument } from './openapi-types.js';

/** O Nginx repassa `/api/`, então o mesmo caminho vale em dev e no Compose. */
export const DOCS_PATH = '/api/docs';
export const OPENAPI_JSON_PATH = `${DOCS_PATH}/openapi.json`;

// CSP do helmet sem `upgrade-insecure-requests`: com ela, acessar por http fora de localhost
// deixaria a página sem estilo e sem script. Vale só para a documentação.
const docsContentSecurityPolicy = helmet.contentSecurityPolicy({
  useDefaults: false,
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:'],
    fontSrc: ["'self'", 'data:'],
    connectSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    frameAncestors: ["'self'"],
  },
});

// Os arquivos da página são relativos a `/api/docs/`; sem a barra final o navegador os procuraria em `/api/`.
const redirectToTrailingSlash: RequestHandler = (request, response, next) => {
  const [path = '', query] = request.originalUrl.split('?');
  if (path.endsWith('/')) {
    next();
    return;
  }
  response.redirect(301, `${path}/${query === undefined ? '' : `?${query}`}`);
};

/** Swagger UI em `/` e o documento em `/openapi.json`; monte em `DOCS_PATH`. */
export function createDocsRouter(document: OpenApiDocument): Router {
  const router = Router();
  const page = {
    customSiteTitle: document.info.title,
    swaggerOptions: { url: OPENAPI_JSON_PATH, persistAuthorization: true },
  };
  router.use(docsContentSecurityPolicy);
  router.get('/openapi.json', (_request, response) => {
    response.json(document);
  });
  router.get('/', redirectToTrailingSlash);
  router.use('/', swaggerUi.serveFiles(undefined, page), swaggerUi.setup(undefined, page));
  return router;
}
