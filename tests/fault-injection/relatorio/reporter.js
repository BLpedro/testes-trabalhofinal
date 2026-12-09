// Script auxiliar (não é teste): reporter do Jest que gera a evidência da execução
// em Markdown, em docs/evidencias/relatorio-fault.md. Usado por `npm run fault:report`.

const fs = require('fs');
const path = require('path');

const SAIDA = path.join(__dirname, '../../../docs/evidencias/relatorio-fault.md');

class RelatorioMarkdown {
  onRunComplete(_contextos, resultado) {
    const linhas = [
      '# Evidência de execução - Fault Injection',
      '',
      `- **Data:** ${new Date().toLocaleString('pt-BR')}`,
      `- **Node.js:** ${process.version}`,
      `- **Total:** ${resultado.numTotalTests} | **Passaram:** ${resultado.numPassedTests} | **Falharam:** ${resultado.numFailedTests}`,
    ];

    const grupos = new Map();
    for (const arquivo of resultado.testResults) {
      for (const teste of arquivo.testResults) {
        const grupo = teste.ancestorTitles.join(' > ');
        if (!grupos.has(grupo)) grupos.set(grupo, []);
        grupos.get(grupo).push(teste);
      }
    }

    for (const [grupo, testes] of grupos) {
      linhas.push('', `## ${grupo}`, '', '| Cenário | Resultado | Tempo |', '|---|---|---|');
      for (const t of testes) {
        const status = t.status === 'passed' ? '✅ Passou' : '❌ Falhou';
        linhas.push(`| ${t.title.replace(/\|/g, '\\|')} | ${status} | ${t.duration ?? 0} ms |`);
      }
    }

    fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
    fs.writeFileSync(SAIDA, `${linhas.join('\n')}\n`);
  }
}

module.exports = RelatorioMarkdown;
