const { createDb, seedServices } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

const db = createDb();
seedServices(db);

createApp(db).listen(PORT, () => {
  console.log(`AgendaFácil rodando em http://localhost:${PORT}`);
});
