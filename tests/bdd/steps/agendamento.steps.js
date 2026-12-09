const assert = require('node:assert');
const request = require('supertest');
const { Given, When, Then } = require('@cucumber/cucumber');

const ID_SERVICO_INEXISTENTE = 9999;

function dataFutura() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

const DATA_FUTURA = dataFutura();

function idDoServico(db, nome) {
  return db.prepare('SELECT id FROM services WHERE nome = ?').get(nome).id;
}

function agendar(app, serviceId, hora) {
  return request(app).post('/appointments').send({
    clienteNome: 'Maria',
    clienteContato: 'maria@email.com',
    serviceId,
    inicio: `${DATA_FUTURA}T${hora}`,
  });
}

Given('que existe um agendamento ativo do serviço {string} às {string} de uma data futura', async function (nome, hora) {
  const resposta = await agendar(this.app, idDoServico(this.db, nome), hora);
  this.agendamentoId = resposta.body.id;
});

When('o cliente agenda o serviço {string} às {string} de uma data futura', async function (nome, hora) {
  this.response = await agendar(this.app, idDoServico(this.db, nome), hora);
});

When('o cliente agenda um serviço inexistente às {string} de uma data futura', async function (hora) {
  this.response = await agendar(this.app, ID_SERVICO_INEXISTENTE, hora);
});

When('o cliente cancela esse agendamento', async function () {
  this.response = await request(this.app).patch(`/appointments/${this.agendamentoId}/cancel`);
});

When('o cliente consulta a disponibilidade do serviço {string} nessa data', async function (nome) {
  this.response = await request(this.app)
    .get('/appointments/availability')
    .query({ date: DATA_FUTURA, serviceId: idDoServico(this.db, nome) });
});

Then('o agendamento deve ter status {string}', function (status) {
  assert.strictEqual(this.response.body.status, status);
});

Then('a mensagem de erro deve informar que o horário está indisponível', function () {
  assert.match(this.response.body.erro, /indisponível/);
});

Then('o horário {string} deve estar disponível', function (hora) {
  assert.ok(this.response.body.horariosDisponiveis.includes(hora));
});

Then('o horário {string} não deve estar disponível', function (hora) {
  assert.ok(!this.response.body.horariosDisponiveis.includes(hora));
});
