// Camada de acesso a dados. Os testes de Fault Injection usam jest.spyOn
// nestas funções para simular falhas no banco.

function listServices(db) {
  return db
    .prepare('SELECT id, nome, descricao, preco, duracao_min AS duracaoMin FROM services ORDER BY id')
    .all();
}

function findById(db, id) {
  return (
    db
      .prepare('SELECT id, nome, descricao, preco, duracao_min AS duracaoMin FROM services WHERE id = ?')
      .get(id) || null
  );
}

module.exports = { listServices, findById };
