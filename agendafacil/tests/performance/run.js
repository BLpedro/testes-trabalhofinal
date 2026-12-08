// Uso:  node tests/performance/run.js 10    (Experimento A)
//       node tests/performance/run.js 30    (Experimento B)
// Variáveis opcionais: BASE_URL (padrão http://localhost:3000), ENDPOINT (padrão /services)
//
// A API precisa estar rodando em outro terminal (npm start).

const autocannon = require('autocannon');
const fs = require('node:fs');
const path = require('node:path');

const conexoes = Number(process.argv[2]);
if (![10, 30].includes(conexoes)) {
  console.error('Informe 10 (experimento A) ou 30 (experimento B).');
  process.exit(1);
}

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
const endpoint = process.env.ENDPOINT || '/services';
const tempos = [];

const instancia = autocannon(
  { url: baseUrl + endpoint, connections: conexoes, duration: 60 },
  (err, r) => {
    if (err) throw err;

    tempos.sort((a, b) => a - b);
    const p95 = tempos.length ? tempos[Math.ceil(tempos.length * 0.95) - 1] : null;
    const falhas = r.errors + r.timeouts + r.non2xx;
    const totalTentativas = r.requests.total + r.errors + r.timeouts;

    const resumo = {
      experimento: conexoes === 10 ? 'A' : 'B',
      endpoint,
      usuariosVirtuais: conexoes,
      duracaoSegundos: 60,
      tempoMedioMs: Number(r.latency.average.toFixed(2)),
      p95Ms: p95,
      rps: Number(r.requests.average.toFixed(2)),
      totalRequisicoes: r.requests.total,
      taxaErrosPct: Number(((falhas / totalTentativas) * 100).toFixed(2)),
    };

    console.table(resumo);

    const dir = path.join(__dirname, 'results');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `resultado-${conexoes}vu.json`), JSON.stringify(resumo, null, 2));
    console.log(`Resultado salvo em tests/performance/results/resultado-${conexoes}vu.json`);
  }
);

autocannon.track(instancia, { renderProgressBar: true });
instancia.on('response', (client, statusCode, resBytes, responseTime) => {
  tempos.push(responseTime);
});
