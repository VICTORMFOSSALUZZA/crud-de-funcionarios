import type { Router } from 'express';

/** Rota registrada no router, no formato `MÉTODO /caminho` com parâmetros do OpenAPI (`{id}`). */
export type RouterOperation = string;

interface RouteLayer {
  route?: { path: string; methods: Record<string, boolean> };
}

/** Lê as rotas realmente registradas no router do Express, para comparar com o documento OpenAPI. */
export function listRouterOperations(router: Router): RouterOperation[] {
  const layers = router.stack as RouteLayer[];
  return layers
    .flatMap((layer) => (layer.route ? [layer.route] : []))
    .flatMap(({ path, methods }) =>
      Object.keys(methods).map(
        (method) => `${method.toUpperCase()} ${path.replace(/:(\w+)/g, '{$1}')}`,
      ),
    )
    .sort();
}
