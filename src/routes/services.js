const express = require('express');
// Importa o módulo (e não a função) para o jest.spyOn conseguir substituí-la.
const serviceRepository = require('../repositories/serviceRepository');

module.exports = function servicesRouter(db) {
  const router = express.Router();

  // RF01 - Consultar serviços disponíveis
  router.get('/', (req, res, next) => {
    try {
      res.status(200).json(serviceRepository.listServices(db));
    } catch (err) {
      next(err);
    }
  });

  return router;
};
