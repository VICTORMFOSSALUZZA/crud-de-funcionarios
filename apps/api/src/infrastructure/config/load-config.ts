export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export interface AppConfig {
  port: number;
  logLevel: LogLevel;
  corsOrigins: string[];
  mongodbUri: string;
  jwtSecret: string;
  /** Quantos proxies confiáveis (Nginx) ficam à frente da API; define o IP real do cliente. */
  trustProxyHops: number;
}

/** Credenciais do administrador criado pelo seed; a API em execução não as lê. */
export interface AdminCredentials {
  username: string;
  password: string;
}

export type Environment = Readonly<Record<string, string | undefined>>;

export class ConfigError extends Error {
  constructor(readonly issues: string[]) {
    super(`Configuração inválida:\n- ${issues.join('\n- ')}`);
    this.name = 'ConfigError';
  }
}

/** Com `secret`, a mensagem não ecoa o valor recebido (URI com usuário e senha, por exemplo). */
class InvalidValue extends Error {
  constructor(
    expected: string,
    readonly secret = false,
  ) {
    super(expected);
  }
}

type Parser<T> = (raw: string) => T;

/** Lê as variáveis uma a uma acumulando os problemas, para reportar todos de uma só vez. */
class EnvironmentReader {
  readonly issues: string[] = [];

  constructor(private readonly env: Environment) {}

  required<T>(name: string, expected: string, parse: Parser<T>, fallback: T): T {
    const raw = this.env[name]?.trim();
    if (!raw) {
      this.issues.push(`${name} ausente; esperado ${expected}`);
      return fallback;
    }
    return this.parse(name, raw, parse, fallback);
  }

  optional<T>(name: string, parse: Parser<T>, fallback: T): T {
    const raw = this.env[name]?.trim();
    if (!raw) return fallback;
    return this.parse(name, raw, parse, fallback);
  }

  private parse<T>(name: string, raw: string, parse: Parser<T>, fallback: T): T {
    try {
      return parse(raw);
    } catch (error) {
      if (!(error instanceof InvalidValue)) throw error;
      const received = error.secret ? '' : `: recebido "${raw}"`;
      this.issues.push(`${name} inválida${received}; esperado ${error.message}`);
      return fallback;
    }
  }
}

function parsePort(raw: string): number {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidValue('inteiro entre 1 e 65535');
  }
  return port;
}

const JWT_SECRET_MIN_LENGTH = 32;
const ADMIN_PASSWORD_MIN_LENGTH = 8;

function parseMinLength(minLength: number): Parser<string> {
  return (raw) => {
    if (raw.length >= minLength) return raw;
    throw new InvalidValue(`texto com pelo menos ${minLength} caracteres`, true);
  };
}

function parseHops(raw: string): number {
  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 0) throw new InvalidValue('inteiro maior ou igual a 0');
  return hops;
}

function parseLogLevel(raw: string): LogLevel {
  const level = LOG_LEVELS.find((candidate) => candidate === raw);
  if (!level) throw new InvalidValue(`um de ${LOG_LEVELS.join(', ')}`);
  return level;
}

function parseOrigin(origin: string): string {
  try {
    const { protocol } = new URL(origin);
    if (protocol === 'http:' || protocol === 'https:') return origin;
  } catch {
    // cai no erro abaixo, com a mensagem de formato esperado
  }
  throw new InvalidValue('origens http(s) separadas por vírgula (ex.: http://localhost:4200)');
}

function parseMongodbUri(raw: string): string {
  if (/^mongodb(\+srv)?:\/\//.test(raw)) return raw;
  throw new InvalidValue('URI começando com mongodb:// ou mongodb+srv://', true);
}

const CORS_ORIGIN_SHAPE = 'uma ou mais origens separadas por vírgula (ex.: http://localhost:4200)';
const JWT_SECRET_SHAPE = `texto com pelo menos ${JWT_SECRET_MIN_LENGTH} caracteres`;
const MONGODB_URI_SHAPE = 'URI do MongoDB (ex.: mongodb://localhost:27017/crud_funcionarios)';

function parseOrigins(raw: string): string[] {
  return raw.split(',').map((origin) => parseOrigin(origin.trim()));
}

/**
 * Lê e valida a configuração da API a partir das variáveis de ambiente.
 * Falha na subida, listando cada variável com problema e o formato esperado.
 */
export function loadConfig(env: Environment = process.env): AppConfig {
  const reader = new EnvironmentReader(env);
  const config: AppConfig = {
    port: reader.optional('PORT', parsePort, 3000),
    logLevel: reader.optional('LOG_LEVEL', parseLogLevel, 'info'),
    corsOrigins: reader.required('CORS_ORIGIN', CORS_ORIGIN_SHAPE, parseOrigins, []),
    mongodbUri: reader.required('MONGODB_URI', MONGODB_URI_SHAPE, parseMongodbUri, ''),
    jwtSecret: reader.required(
      'JWT_SECRET',
      JWT_SECRET_SHAPE,
      parseMinLength(JWT_SECRET_MIN_LENGTH),
      '',
    ),
    trustProxyHops: reader.optional('TRUST_PROXY_HOPS', parseHops, 0),
  };
  if (reader.issues.length > 0) throw new ConfigError(reader.issues);
  return config;
}

/**
 * Lê o administrador do seed (`ADMIN_USERNAME` e `ADMIN_PASSWORD`). Fica separado de
 * `loadConfig` porque só o seed precisa delas.
 */
export function loadAdminCredentials(env: Environment = process.env): AdminCredentials {
  const reader = new EnvironmentReader(env);
  const credentials: AdminCredentials = {
    username: reader.required('ADMIN_USERNAME', 'nome de usuário não vazio', (raw) => raw, ''),
    password: reader.required(
      'ADMIN_PASSWORD',
      `texto com pelo menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres`,
      parseMinLength(ADMIN_PASSWORD_MIN_LENGTH),
      '',
    ),
  };
  if (reader.issues.length > 0) throw new ConfigError(reader.issues);
  return credentials;
}
