const express = require('express');
// Importa o módulo (e não as funções) para o jest.spyOn conseguir substituí-las.
const appointmentService = require('../services/appointmentService');

module.exports = function appointmentsRouter(db) {
  const router = express.Router();

  // Executa a ação e delega qualquer erro ao tratador central.
  const handle = (status, acao) => (req, res, next) => {
    try {
      res.status(status).json(acao(req));
    } catch (err) {
      next(err);
    }
  };

  // RF02 - Realizar agendamento
  router.post('/', handle(201, (req) => appointmentService.create(db, req.body)));

  // RF05 - Verificar disponibilidade (precisa vir antes de /:id)
  router.get('/availability', handle(200, (req) => appointmentService.availability(db, req.query)));

  // RF03 - Consultar agendamentos
  router.get('/', handle(200, (req) => appointmentService.list(db, req.query)));
  router.get('/:id', handle(200, (req) => appointmentService.getById(db, req.params.id)));

  // RF04 - Cancelar agendamento
  router.patch('/:id/cancel', handle(200, (req) => appointmentService.cancel(db, req.params.id)));

  return router;
};
