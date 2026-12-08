const express = require('express');
const servicesRouter = require('./routes/services');

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/services', servicesRouter(db));

  // Tratamento central de erros: nunca expor stack trace ao cliente.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[erro]', err.message);
    res.status(500).json({ erro: 'Erro interno. Tente novamente mais tarde.' });
  });

  return app;
}

module.exports = { createApp };
