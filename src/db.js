const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const SERVICOS_INICIAIS = [
  ['Corte de cabelo', 'Corte masculino ou feminino', 50.0, 30],
  ['Barba', 'Aparar e modelar a barba', 30.0, 20],
  ['Coloração', 'Coloração completa', 120.0, 90],
  ['Manicure', 'Cuidado completo das unhas das mãos', 40.0, 45],
];

function createDb(file = process.env.DB_FILE || 'agendafacil.db') {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new Database(file);
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      preco REAL NOT NULL,
      duracao_min INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_nome TEXT NOT NULL,
      cliente_contato TEXT NOT NULL,
      service_id INTEGER NOT NULL REFERENCES services(id),
      inicio TEXT NOT NULL,
      fim TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ATIVO'
    );
  `);

  return db;
}

function seedServices(db) {
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM services').get();
  if (total > 0) return 0;

  const insert = db.prepare(
    'INSERT INTO services (nome, descricao, preco, duracao_min) VALUES (?, ?, ?, ?)'
  );
  const insertAll = db.transaction((linhas) => linhas.forEach((l) => insert.run(...l)));
  insertAll(SERVICOS_INICIAIS);
  return SERVICOS_INICIAIS.length;
}

module.exports = { createDb, seedServices };
