// Exemplo de Fault Injection (RF01 - Consultar serviços).
// Troque/adicione cenários para RF02 (persistência) e RF04 (cancelamento).

const request = require('supertest');
const { createDb, seedServices } = require('../../src/db');
const { createApp } = require('../../src/app');
const serviceRepository = require('../../src/repositories/serviceRepository');

describe('Fault Injection - GET /services', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    seedServices(db);
    app = createApp(db);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    db.close();
  });

  test('Cenário A: falha de acesso ao banco -> erro controlado, sem vazar detalhes', async () => {
    // Falha injetada: o repositório lança exceção ao consultar.
    jest.spyOn(serviceRepository, 'listServices').mockImplementation(() => {
      throw new Error('SQLITE_IOERR: disk I/O error');
    });

    const res = await request(app).get('/services');

    expect(res.status).toBe(500);
    expect(res.body.erro).toBeDefined();
    // Não pode expor a mensagem interna nem stack trace.
    expect(JSON.stringify(res.body)).not.toMatch(/SQLITE|stack|at /);
  });

  test('Cenário B: banco indisponível, mas a aplicação se recupera depois da falha', async () => {
    const spy = jest.spyOn(serviceRepository, 'listServices').mockImplementationOnce(() => {
      throw new Error('SQLITE_BUSY: database is locked');
    });

    const falha = await request(app).get('/services');
    expect(falha.status).toBe(500);

    // A segunda chamada usa a implementação real: o sistema deve voltar ao normal.
    const ok = await request(app).get('/services');
    expect(ok.status).toBe(200);
    expect(ok.body.length).toBeGreaterThan(0);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
