// Uso:
//   node src/seed.js          -> cadastra os serviços iniciais (se ainda não existirem)
//   node src/seed.js 500      -> além disso, cria 500 agendamentos ATIVOS (sem conflitos),
//                                começando amanhã, para os testes de desempenho
const { createDb, seedServices } = require('./db');
const config = require('./config');
const { formatar, agora } = require('./utils/datetime');

const db = createDb();
const inseridos = seedServices(db);
console.log(inseridos ? `${inseridos} serviços cadastrados.` : 'Serviços já existiam.');

const quantidade = Number(process.argv[2]) || 0;
if (quantidade > 0) {
  const servicos = db.prepare('SELECT id, duracao_min AS duracaoMin FROM services ORDER BY id').all();
  const insert = db.prepare(
    `INSERT INTO appointments (cliente_nome, cliente_contato, service_id, inicio, fim, status)
     VALUES (?, ?, ?, ?, ?, 'ATIVO')`
  );

  const amanha = Math.floor(agora() / 1440) * 1440 + 1440; // meia-noite de amanhã
  let dia = amanha;
  let cursor = dia + config.ABERTURA_MIN;

  const criar = db.transaction(() => {
    for (let i = 0; i < quantidade; i++) {
      const s = servicos[i % servicos.length];
      if (cursor + s.duracaoMin > dia + config.FECHAMENTO_MIN) {
        dia += 1440;
        cursor = dia + config.ABERTURA_MIN;
      }
      insert.run(`Cliente ${i + 1}`, `cliente${i + 1}@exemplo.com`, s.id, formatar(cursor), formatar(cursor + s.duracaoMin));
      cursor += s.duracaoMin + config.PASSO_MIN; // deixa uma folga entre atendimentos
    }
  });
  criar();

  console.log(
    `${quantidade} agendamentos criados de ${formatar(amanha).slice(0, 10)} a ${formatar(dia).slice(0, 10)}.`
  );
}
