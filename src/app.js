const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./docs/openapi');
const servicesRouter = require('./routes/services');
const appointmentsRouter = require('./routes/appointments');
const { AppError } = require('./errors');

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/services', servicesRouter(db));
  app.use('/appointments', appointmentsRouter(db));
  app.get('/docs.json', (req, res) => res.status(200).json(openapi));
  app.use('/docs', swaggerUi.serve);
  app.get('/docs', swaggerUi.setup(openapi));

  app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

  // Tratamento central de erros: nunca expor stack trace ao cliente.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({ erro: err.message });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
    }
    console.error('[erro]', err.message);
    return res.status(500).json({ erro: 'Erro interno. Tente novamente mais tarde.' });
  });

  return app;
}

module.exports = { createApp };
