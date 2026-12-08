const { Before, After } = require('@cucumber/cucumber');
const { createDb, seedServices } = require('../../../src/db');
const { createApp } = require('../../../src/app');

// Cada cenário roda com um banco em memória novo e isolado.
Before(function () {
  this.db = createDb(':memory:');
  this.app = createApp(this.db);
  this.response = null;
});

After(function () {
  this.db.close();
});

module.exports = { seedServices };
