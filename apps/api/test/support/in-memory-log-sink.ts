export interface LogEntry {
  level: number;
  msg?: string;
  req?: { id?: string; method?: string; url?: string };
  res?: { statusCode?: number };
  err?: { message?: string; stack?: string };
}

/** Destino de log fake: guarda as linhas JSON emitidas pelo pino para os testes inspecionarem. */
export class InMemoryLogSink {
  private readonly lines: string[] = [];

  write(line: string): void {
    this.lines.push(line);
  }

  entries(): LogEntry[] {
    return this.lines.map((line) => JSON.parse(line) as LogEntry);
  }
}
