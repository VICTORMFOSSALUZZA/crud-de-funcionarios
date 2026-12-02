/** Porta do relógio: a aplicação pergunta a hora por aqui, o que permite fixá-la nos testes. */
export interface Clock {
  now(): Date;
}
