// Acesso a dados de agendamentos. Os testes de Fault Injection usam jest.spyOn
// nestas funções (ex.: insert, updateStatus) para simular falhas na persistência.

const COLUNAS = `id, cliente_nome AS clienteNome, cliente_contato AS clienteContato,
  service_id AS serviceId, inicio, fim, status`;

function insert(db, { clienteNome, clienteContato, serviceId, inicio, fim }) {
  const info = db
    .prepare(
      `INSERT INTO appointments (cliente_nome, cliente_contato, service_id, inicio, fim, status)
       VALUES (?, ?, ?, ?, ?, 'ATIVO')`
    )
    .run(clienteNome, clienteContato, serviceId, inicio, fim);
  return Number(info.lastInsertRowid);
}

function findById(db, id) {
  return db.prepare(`SELECT ${COLUNAS} FROM appointments WHERE id = ?`).get(id) || null;
}

function list(db, { status, data } = {}) {
  const filtros = [];
  const params = [];
  if (status) {
    filtros.push('status = ?');
    params.push(status);
  }
  if (data) {
    filtros.push('inicio LIKE ?');
    params.push(`${data}%`);
  }
  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  return db.prepare(`SELECT ${COLUNAS} FROM appointments ${where} ORDER BY inicio, id`).all(...params);
}

// Agendamentos ATIVOS que se sobrepõem ao intervalo [inicio, fim).
// Usado tanto na verificação de conflito (RN04) quanto na disponibilidade (RF05).
function findActiveOverlapping(db, inicio, fim) {
  return db
    .prepare(
      `SELECT ${COLUNAS} FROM appointments
       WHERE status = 'ATIVO' AND inicio < ? AND fim > ?
       ORDER BY inicio`
    )
    .all(fim, inicio);
}

function updateStatus(db, id, status) {
  return db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id).changes;
}

module.exports = { insert, findById, list, findActiveOverlapping, updateStatus };
