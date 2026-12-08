const assert = require('node:assert');
const request = require('supertest');
const { Given, When, Then } = require('@cucumber/cucumber');
const { seedServices } = require('../../../src/db');

Given('que existem serviços cadastrados', function () {
  seedServices(this.db);
});

When('o cliente consulta os serviços', async function () {
  this.response = await request(this.app).get('/services');
});

Then('o sistema deve responder com status {int}', function (status) {
  assert.strictEqual(this.response.status, status);
});

Then('a lista deve conter pelo menos {int} serviço', function (minimo) {
  assert.ok(Array.isArray(this.response.body));
  assert.ok(this.response.body.length >= minimo);
});

Then('cada serviço deve informar nome, preço e duração', function () {
  for (const s of this.response.body) {
    assert.ok(s.nome, 'nome ausente');
    assert.strictEqual(typeof s.preco, 'number');
    assert.strictEqual(typeof s.duracaoMin, 'number');
  }
});
