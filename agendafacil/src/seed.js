const { createDb, seedServices } = require('./db');

const db = createDb();
const inseridos = seedServices(db);
console.log(inseridos ? `${inseridos} serviços cadastrados.` : 'Serviços já existiam, nada a fazer.');
