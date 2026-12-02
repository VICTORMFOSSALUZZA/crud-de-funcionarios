import type {
  OpenAPIObject,
  ParameterObject,
  PathsObject,
  ReferenceObject,
  ResponseObject,
  SchemaObject,
} from 'openapi3-ts/oas31';

/** Apelidos curtos dos tipos do OpenAPI 3.1; o pacote `openapi3-ts` só entra como tipo. */
export type OpenApiDocument = OpenAPIObject;
export type OpenApiPaths = PathsObject;
export type OpenApiSchema = SchemaObject;
export type OpenApiReference = ReferenceObject;
export type OpenApiResponse = ResponseObject;
export type OpenApiParameter = ParameterObject;

export type ComponentGroup = 'schemas' | 'responses' | 'parameters';

/** Atalho para `{ $ref: '#/components/<grupo>/<nome>' }`. */
export function componentRef(group: ComponentGroup, name: string): OpenApiReference {
  return { $ref: `#/components/${group}/${name}` };
}
