import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { type Connection } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongooseEmployeeRepository } from './mongoose-employee-repository.js';

const ACTOR = 'ana.admin';

const draft = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
} as const;

describe('MongooseEmployeeRepository (MongoDB em memória)', () => {
  let server: MongoMemoryServer;
  let connection: Connection;
  let repository: MongooseEmployeeRepository;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    connection = await mongoose.createConnection(server.getUri('crud_test')).asPromise();
    repository = new MongooseEmployeeRepository(connection);
    await repository.ensureIndexes();
  }, 120_000);

  afterAll(async () => {
    await connection.close();
    await server.stop();
  });

  beforeEach(async () => {
    await connection.collection('employees').deleteMany({});
  });

  it('grava e devolve o funcionário com id e sem campos de persistência', async () => {
    const created = await repository.create(draft, ACTOR);

    expect(created.id).toMatch(/^[0-9a-f]{24}$/);
    expect(created).toEqual({ ...draft, id: created.id });
  });

  it('persiste a data de demissão quando informada', async () => {
    const created = await repository.create({ ...draft, terminationDate: '2026-03-01' }, ACTOR);

    const raw = await connection.collection('employees').findOne({});
    expect(created.terminationDate).toBe('2026-03-01');
    expect(raw).toMatchObject({ terminationDate: '2026-03-01', hireDate: '2026-01-10' });
  });

  it('grava timestamps e cria os índices de nome e data de admissão', async () => {
    await repository.create(draft, ACTOR);

    const raw = await connection.collection('employees').findOne({});
    const indexes = await connection.collection('employees').indexes();
    expect(raw?.['createdAt']).toBeInstanceOf(Date);
    expect(indexes.map((index) => Object.keys(index.key)[0])).toEqual(
      expect.arrayContaining(['name', 'hireDate']),
    );
  });

  describe('findPage', () => {
    const everyone = { page: 1, limit: 50 } as const;

    function namesOf(page: { items: { name: string }[] }): string[] {
      return page.items.map((employee) => employee.name);
    }

    it('devolve página vazia quando a coleção não tem funcionários', async () => {
      expect(await repository.findPage(everyone)).toEqual({ items: [], total: 0 });
    });

    it('ordena pela data de admissão, da mais antiga para a mais recente', async () => {
      await repository.create({ ...draft, name: 'Carla', hireDate: '2026-03-01' }, ACTOR);
      await repository.create({ ...draft, name: 'Bruno', hireDate: '2024-12-31' }, ACTOR);
      await repository.create({ ...draft, name: 'Ana', hireDate: '2025-06-15' }, ACTOR);

      const { items } = await repository.findPage(everyone);

      expect(items.map((employee) => employee.hireDate)).toEqual([
        '2024-12-31',
        '2025-06-15',
        '2026-03-01',
      ]);
    });

    it('desempata pelo nome sem diferenciar acentos nem maiúsculas', async () => {
      await repository.create({ ...draft, name: 'Eduardo Reis' }, ACTOR);
      await repository.create({ ...draft, name: 'Éder Lima' }, ACTOR);
      await repository.create({ ...draft, name: 'ana Costa' }, ACTOR);

      expect(namesOf(await repository.findPage(everyone))).toEqual([
        'ana Costa',
        'Éder Lima',
        'Eduardo Reis',
      ]);
    });

    it('devolve entidades do domínio, sem campos de persistência', async () => {
      const created = await repository.create({ ...draft, terminationDate: '2026-03-01' }, ACTOR);

      expect((await repository.findPage(everyone)).items).toEqual([created]);
    });

    it('não inclui funcionários excluídos logicamente, nem no total', async () => {
      const kept = await repository.create({ ...draft, name: 'Ana' }, ACTOR);
      const removed = await repository.create({ ...draft, name: 'Bruno' }, ACTOR);
      await repository.softDelete(removed.id, new Date(), ACTOR);

      expect(await repository.findPage(everyone)).toEqual({ items: [kept], total: 1 });
    });

    describe('paginação', () => {
      beforeEach(async () => {
        for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Dani', 'Elis'].entries()) {
          await repository.create({ ...draft, name, hireDate: `2025-01-0${index + 1}` }, ACTOR);
        }
      });

      it('corta pelo limite e informa o total de todas as páginas', async () => {
        const page = await repository.findPage({ page: 2, limit: 2 });

        expect(namesOf(page)).toEqual(['Caio', 'Dani']);
        expect(page.total).toBe(5);
      });

      it('devolve a última página parcial', async () => {
        expect(namesOf(await repository.findPage({ page: 3, limit: 2 }))).toEqual(['Elis']);
      });

      it('devolve itens vazios, mas o total, além da última página', async () => {
        expect(await repository.findPage({ page: 4, limit: 2 })).toEqual({ items: [], total: 5 });
      });

      it('mantém a ordem entre páginas mesmo com admissões no mesmo dia', async () => {
        await connection
          .collection('employees')
          .updateMany({}, { $set: { hireDate: '2025-05-05' } });

        const pages = await Promise.all(
          [1, 2, 3].map((page) => repository.findPage({ page, limit: 2 })),
        );

        expect(pages.flatMap(namesOf)).toEqual(['Ana', 'Bia', 'Caio', 'Dani', 'Elis']);
      });
    });

    describe('filtros', () => {
      beforeEach(async () => {
        await repository.create({ ...draft, name: 'José Álvares', hireDate: '2025-01-01' }, ACTOR);
        await repository.create(
          {
            ...draft,
            name: 'Joana Alves',
            hireDate: '2025-02-01',
            terminationDate: '2025-08-01',
            closingPeriod: 'ANNUAL',
          },
          ACTOR,
        );
        await repository.create(
          {
            ...draft,
            name: 'Marcos Lima',
            hireDate: '2025-03-01',
            closingPeriod: 'ANNUAL',
          },
          ACTOR,
        );
        await repository.create({ ...draft, name: 'Joaquim 100%', hireDate: '2025-04-01' }, ACTOR);
      });

      it('filtra o nome por trecho, sem diferenciar maiúsculas nem acentos', async () => {
        expect(namesOf(await repository.findPage({ ...everyone, name: 'JOSE' }))).toEqual([
          'José Álvares',
        ]);
        expect(namesOf(await repository.findPage({ ...everyone, name: 'álvar' }))).toEqual([
          'José Álvares',
        ]);
      });

      it('acha o nome no meio do texto', async () => {
        expect(namesOf(await repository.findPage({ ...everyone, name: 'arcos li' }))).toEqual([
          'Marcos Lima',
        ]);
      });

      it.each(['.*', '(', '[a-z]', '^Jo', '\\', 'Jo|Ma', '$'])(
        'trata %s como texto literal, sem interpretar expressão regular',
        async (name) => {
          const page = await repository.findPage({ ...everyone, name });

          expect(page).toEqual({ items: [], total: 0 });
        },
      );

      it('acha caracteres especiais quando fazem parte do nome', async () => {
        expect(namesOf(await repository.findPage({ ...everyone, name: '100%' }))).toEqual([
          'Joaquim 100%',
        ]);
      });

      it('filtra ativos e desligados pela data de demissão', async () => {
        const active = await repository.findPage({ ...everyone, status: 'active' });
        const terminated = await repository.findPage({ ...everyone, status: 'terminated' });

        expect(namesOf(active)).toEqual(['José Álvares', 'Marcos Lima', 'Joaquim 100%']);
        expect(namesOf(terminated)).toEqual(['Joana Alves']);
      });

      it('considera ativo quem teve a data de demissão removida na edição', async () => {
        const [terminated] = (await repository.findPage({ ...everyone, status: 'terminated' }))
          .items;
        await repository.update(terminated?.id ?? '', { ...draft, name: 'Joana Alves' }, ACTOR);

        const page = await repository.findPage({ ...everyone, status: 'terminated' });

        expect(page.total).toBe(0);
      });

      it('filtra pela periodicidade de fechamento', async () => {
        const page = await repository.findPage({ ...everyone, closingPeriod: 'ANNUAL' });

        expect(namesOf(page)).toEqual(['Joana Alves', 'Marcos Lima']);
      });

      it('combina nome, situação, periodicidade e paginação', async () => {
        const page = await repository.findPage({
          page: 2,
          limit: 1,
          name: 'jo',
          status: 'active',
          closingPeriod: 'MONTHLY',
        });

        expect(namesOf(page)).toEqual(['Joaquim 100%']);
        expect(page.total).toBe(2);
      });

      it('exclui os removidos mesmo quando o nome casa', async () => {
        const [first] = (await repository.findPage({ ...everyone, name: 'jose' })).items;
        await repository.softDelete(first?.id ?? '', new Date(), ACTOR);

        expect((await repository.findPage({ ...everyone, name: 'jose' })).total).toBe(0);
      });

      it('acompanha o nome depois de uma edição', async () => {
        const [first] = (await repository.findPage({ ...everyone, name: 'marcos' })).items;
        await repository.update(first?.id ?? '', { ...draft, name: 'Márcio Rocha' }, ACTOR);

        expect((await repository.findPage({ ...everyone, name: 'marcos' })).total).toBe(0);
        expect(namesOf(await repository.findPage({ ...everyone, name: 'MARCIO' }))).toEqual([
          'Márcio Rocha',
        ]);
      });
    });
  });

  describe('backfillNameSearch', () => {
    it('torna encontráveis os documentos gravados antes do campo de busca', async () => {
      await connection.collection('employees').insertOne({ ...draft, name: 'Conceição Dias' });

      const before = await repository.findPage({ page: 1, limit: 10, name: 'conceicao' });
      const updated = await repository.backfillNameSearch();
      const after = await repository.findPage({ page: 1, limit: 10, name: 'conceicao' });

      expect([before.total, updated, after.total]).toEqual([0, 1, 1]);
    });

    it('soma os documentos de todos os lotes quando há mais de um', async () => {
      const legacy = Array.from({ length: 1001 }, (_, index) => ({
        ...draft,
        name: `Antigo ${index}`,
      }));
      await connection.collection('employees').insertMany(legacy);

      expect(await repository.backfillNameSearch()).toBe(1001);
      expect(await repository.backfillNameSearch()).toBe(0);
    });

    it('preenche também os excluídos e não refaz quem já tem o campo', async () => {
      await repository.create(draft, ACTOR);
      await connection
        .collection('employees')
        .insertOne({ ...draft, name: 'Zé', deletedAt: new Date('2026-02-01') });

      expect(await repository.backfillNameSearch()).toBe(1);
      expect(await repository.backfillNameSearch()).toBe(0);
    });
  });

  describe('softDelete', () => {
    it('grava deletedAt sem apagar o documento e devolve true', async () => {
      const created = await repository.create(draft, ACTOR);
      const deletedAt = new Date('2026-12-01T10:30:00.000Z');

      const found = await repository.softDelete(created.id, deletedAt, ACTOR);

      const raw = await connection.collection('employees').findOne({});
      expect(found).toBe(true);
      expect(raw?.['deletedAt']).toEqual(deletedAt);
    });

    it('devolve false e mantém o primeiro deletedAt quando já estava excluído', async () => {
      const created = await repository.create(draft, ACTOR);
      const firstDeletion = new Date('2026-12-01T10:30:00.000Z');
      await repository.softDelete(created.id, firstDeletion, ACTOR);

      const found = await repository.softDelete(
        created.id,
        new Date('2026-12-02T00:00:00.000Z'),
        ACTOR,
      );

      const raw = await connection.collection('employees').findOne({});
      expect(found).toBe(false);
      expect(raw?.['deletedAt']).toEqual(firstDeletion);
    });

    it('devolve false para id inexistente', async () => {
      expect(await repository.softDelete('64b7f0c2a1b2c3d4e5f60718', new Date(), ACTOR)).toBe(
        false,
      );
    });

    it('devolve false para id malformado, sem lançar erro de conversão', async () => {
      expect(await repository.softDelete('abc', new Date(), ACTOR)).toBe(false);
    });
  });
  describe('findById', () => {
    it('devolve o funcionário pelo id', async () => {
      const created = await repository.create(draft, ACTOR);

      expect(await repository.findById(created.id)).toEqual(created);
    });

    it('devolve undefined para um id que não existe', async () => {
      expect(await repository.findById('64b7f0c2a1b2c3d4e5f60718')).toBeUndefined();
    });

    it('trata id malformado como não encontrado, sem lançar erro', async () => {
      expect(await repository.findById('não-é-um-id')).toBeUndefined();
    });

    it('ignora documentos com deletedAt preenchido', async () => {
      const created = await repository.create(draft, ACTOR);
      await connection
        .collection('employees')
        .updateOne({}, { $set: { deletedAt: new Date('2026-02-01') } });

      expect(await repository.findById(created.id)).toBeUndefined();
    });
  });

  describe('update', () => {
    it('substitui os dados e devolve o funcionário atualizado', async () => {
      const created = await repository.create(draft, ACTOR);
      const changes = { ...draft, name: 'Ana Souza Lima', shiftEnd: '18:00' };

      const updated = await repository.update(created.id, changes, ACTOR);

      expect(updated).toEqual({ ...changes, id: created.id });
      expect(await repository.findById(created.id)).toEqual(updated);
    });

    it('remove a data de demissão quando a substituição não a informa', async () => {
      const created = await repository.create({ ...draft, terminationDate: '2026-03-01' }, ACTOR);

      const updated = await repository.update(created.id, draft, ACTOR);

      const raw = await connection.collection('employees').findOne({});
      expect(updated?.terminationDate).toBeUndefined();
      expect(raw).not.toHaveProperty('terminationDate');
    });

    it('define a data de demissão quando passa a ser informada', async () => {
      const created = await repository.create(draft, ACTOR);

      const updated = await repository.update(
        created.id,
        {
          ...draft,
          terminationDate: '2026-03-01',
        },
        ACTOR,
      );

      expect(updated?.terminationDate).toBe('2026-03-01');
    });

    it('devolve undefined e não cria nada para id inexistente ou malformado', async () => {
      expect(await repository.update('64b7f0c2a1b2c3d4e5f60718', draft, ACTOR)).toBeUndefined();
      expect(await repository.update('não-é-um-id', draft, ACTOR)).toBeUndefined();
      expect(await connection.collection('employees').countDocuments()).toBe(0);
    });

    it('não altera documentos com deletedAt preenchido', async () => {
      const created = await repository.create(draft, ACTOR);
      await connection
        .collection('employees')
        .updateOne({}, { $set: { deletedAt: new Date('2026-02-01') } });

      const updated = await repository.update(created.id, { ...draft, name: 'Outro Nome' }, ACTOR);

      const raw = await connection.collection('employees').findOne({});
      expect(updated).toBeUndefined();
      expect(raw?.['name']).toBe('Ana Souza');
    });
  });

  describe('auditoria', () => {
    async function rawEmployee(): Promise<Record<string, unknown> | null> {
      return connection.collection('employees').findOne({});
    }

    it('grava createdBy e updatedBy na criação, sem expô-los na entidade', async () => {
      const created = await repository.create(draft, 'ana.admin');

      expect(await rawEmployee()).toMatchObject({ createdBy: 'ana.admin', updatedBy: 'ana.admin' });
      expect(created).not.toHaveProperty('createdBy');
      expect(await repository.findById(created.id)).not.toHaveProperty('updatedBy');
    });

    it('troca updatedBy na edição e mantém createdBy', async () => {
      const created = await repository.create(draft, 'ana.admin');

      await repository.update(created.id, { ...draft, name: 'Ana Lima' }, 'bruno.editor');

      expect(await rawEmployee()).toMatchObject({
        createdBy: 'ana.admin',
        updatedBy: 'bruno.editor',
      });
    });

    it('grava deletedBy junto de deletedAt na exclusão lógica', async () => {
      const created = await repository.create(draft, 'ana.admin');

      await repository.softDelete(created.id, new Date('2026-12-01T10:30:00.000Z'), 'carla.admin');

      expect(await rawEmployee()).toMatchObject({ deletedBy: 'carla.admin' });
    });

    it('não troca deletedBy quando a segunda exclusão é recusada', async () => {
      const created = await repository.create(draft, 'ana.admin');
      await repository.softDelete(created.id, new Date(), 'carla.admin');

      await repository.softDelete(created.id, new Date(), 'outro.admin');

      expect(await rawEmployee()).toMatchObject({ deletedBy: 'carla.admin' });
    });

    it('não grava updatedBy quando a edição não encontra o funcionário', async () => {
      const created = await repository.create(draft, 'ana.admin');
      await repository.softDelete(created.id, new Date(), 'carla.admin');

      await repository.update(created.id, draft, 'bruno.editor');

      expect(await rawEmployee()).toMatchObject({ updatedBy: 'ana.admin' });
    });
  });
});
