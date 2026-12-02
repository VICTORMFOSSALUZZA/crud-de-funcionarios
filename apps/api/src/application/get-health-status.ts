export interface HealthStatus {
  status: 'ok';
  version: string;
}

/** Caso de uso do health check: confirma que a API está de pé e informa a versão em execução. */
export class GetHealthStatus {
  constructor(private readonly version: string) {}

  execute(): HealthStatus {
    return { status: 'ok', version: this.version };
  }
}
