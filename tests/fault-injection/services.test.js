// Testes de Fault Injection:
// - RF01: Consultar serviços (exemplo)
// - RF04: Cancelar agendamento (RN05 e RN06)

const request = require('supertest');
const { createDb, seedServices } = require('../../src/db');
const { createApp } = require('../../src/app');
const serviceRepository = require('../../src/repositories/serviceRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');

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

describe('Fault Injection - PATCH /appointments/:id/cancel (RF04)', () => {
  const DATA = '2099-12-20';
  const HORARIO = '10:00';
  const SERVICE_ID = 1;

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

  async function criarAgendamento() {
    const res = await request(app).post('/appointments').send({
      clienteNome: 'Maria',
      clienteContato: 'maria@email.com',
      serviceId: SERVICE_ID,
      inicio: `${DATA}T${HORARIO}`,
    });
    expect(res.status).toBe(201);
    return res.body;
  }

  function expectErroControlado(res) {
    expect(res.status).toBe(500);
    expect(res.body.erro).toBeDefined();
    expect(JSON.stringify(res.body)).not.toMatch(/SQLITE|stack|at /);
  }

  async function expectAgendamentoAtivoEOcupado(id) {
    const row = db.prepare('SELECT status FROM appointments WHERE id = ?').get(id);
    expect(row.status).toBe('ATIVO');

    const disp = await request(app).get(`/appointments/availability?date=${DATA}&serviceId=${SERVICE_ID}`);
    expect(disp.status).toBe(200);
    expect(disp.body.horariosDisponiveis).not.toContain(HORARIO);
  }

  async function expectAgendamentoCanceladoELivre(res, id) {
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CANCELADO');

    const row = db.prepare('SELECT status FROM appointments WHERE id = ?').get(id);
    expect(row.status).toBe('CANCELADO');

    const disp = await request(app).get(`/appointments/availability?date=${DATA}&serviceId=${SERVICE_ID}`);
    expect(disp.status).toBe(200);
    expect(disp.body.horariosDisponiveis).toContain(HORARIO);
  }

  test('Cenário 1: falha transitória na 1ª chamada de findById -> erro controlado e recuperação na retentativa (RN05/RN06)', async () => {
    const agendamento = await criarAgendamento();
    const updateSpy = jest.spyOn(appointmentRepository, 'updateStatus');
    jest.spyOn(appointmentRepository, 'findById').mockImplementationOnce(() => {
      throw new Error('SQLITE_BUSY: database is locked');
    });

    const falha = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(falha);
    expect(updateSpy).not.toHaveBeenCalled();
    await expectAgendamentoAtivoEOcupado(agendamento.id);

    const ok = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    await expectAgendamentoCanceladoELivre(ok, agendamento.id);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });

  test('Cenário 1.2: falha persistente na 1ª chamada de findById -> erro controlado sem alterar estado', async () => {
    const agendamento = await criarAgendamento();
    const updateSpy = jest.spyOn(appointmentRepository, 'updateStatus');
    jest.spyOn(appointmentRepository, 'findById').mockImplementation(() => {
      throw new Error('SQLITE_IOERR: disk I/O error');
    });

    const primeira = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(primeira);

    const retentativa = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(retentativa);

    expect(updateSpy).not.toHaveBeenCalled();
    await expectAgendamentoAtivoEOcupado(agendamento.id);
  });

  test('Cenário 2: falha transitória no updateStatus -> preserva ATIVO e recupera na retentativa (RN05/RN06)', async () => {
    const agendamento = await criarAgendamento();
    jest.spyOn(appointmentRepository, 'updateStatus').mockImplementationOnce(() => {
      throw new Error('SQLITE_BUSY: database is locked');
    });

    const falha = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(falha);
    await expectAgendamentoAtivoEOcupado(agendamento.id);

    const ok = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    await expectAgendamentoCanceladoELivre(ok, agendamento.id);
  });

  test('Cenário 2.1: falha persistente no updateStatus -> aborta operação e mantém horário ocupado', async () => {
    const agendamento = await criarAgendamento();
    jest.spyOn(appointmentRepository, 'updateStatus').mockImplementation(() => {
      throw new Error('SQLITE_IOERR: disk I/O error');
    });

    const primeira = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(primeira);

    const retentativa = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(retentativa);

    await expectAgendamentoAtivoEOcupado(agendamento.id);
  });

  test('Cenário 2.2: falha silenciosa no updateStatus (0 linhas afetadas) -> retorna erro controlado e recupera na retentativa', async () => {
    const agendamento = await criarAgendamento();
    jest.spyOn(appointmentRepository, 'updateStatus').mockReturnValueOnce(0);

    const falha = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(falha);
    await expectAgendamentoAtivoEOcupado(agendamento.id);

    const ok = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    await expectAgendamentoCanceladoELivre(ok, agendamento.id);
  });

  test('Cenário 3: falha transitória na 2ª chamada de findById -> rollback e recuperação na retentativa (RN05/RN06)', async () => {
    const agendamento = await criarAgendamento();
    const findByIdReal = appointmentRepository.findById;
    jest
      .spyOn(appointmentRepository, 'findById')
      .mockImplementationOnce(findByIdReal)
      .mockImplementationOnce(() => {
        throw new Error('SQLITE_IOERR: disk I/O error');
      });

    const falha = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(falha);
    await expectAgendamentoAtivoEOcupado(agendamento.id);

    const ok = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    await expectAgendamentoCanceladoELivre(ok, agendamento.id);
  });

  test('Cenário 3.1: falha persistente na 2ª chamada de findById -> rollback em todas as tentativas', async () => {
    const agendamento = await criarAgendamento();
    const findByIdReal = appointmentRepository.findById;
    let chamadas = 0;
    jest.spyOn(appointmentRepository, 'findById').mockImplementation((...args) => {
      chamadas += 1;
      if (chamadas % 2 === 0) {
        throw new Error('SQLITE_IOERR: disk I/O error');
      }
      return findByIdReal(...args);
    });

    const primeira = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(primeira);
    await expectAgendamentoAtivoEOcupado(agendamento.id);

    const retentativa = await request(app).patch(`/appointments/${agendamento.id}/cancel`);
    expectErroControlado(retentativa);
    await expectAgendamentoAtivoEOcupado(agendamento.id);
  });
});
