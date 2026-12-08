const { createDb, seedServices } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

const db = createDb();
seedServices(db);

const server = createApp(db).listen(PORT, () => {
  console.log(`AgendaFácil rodando em http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`Recebido ${signal}, encerrando servidor...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
