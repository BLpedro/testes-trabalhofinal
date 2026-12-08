# AgendaFácil

API REST de agendamento de serviços, desenvolvida para o Trabalho Final de Teste de Software.

**Stack:** Node.js · Express · SQLite (better-sqlite3) · cucumber-js (BDD) · Jest + supertest (Fault Injection) · autocannon (desempenho)

## Pré-requisitos

- Node.js 20 ou superior (`node -v`)
- Git

## Instalação

```bash
npm install
```

## Executando a aplicação

```bash
npm start          # http://localhost:3000
```

O banco SQLite (`agendafacil.db`) é criado na primeira execução, com serviços iniciais.

Teste rápido: `curl http://localhost:3000/services`

## Executando os testes

| Desafio | Comando | Evidências geradas |
|---|---|---|
| 1. BDD | `npm run bdd` | `docs/evidencias/relatorio-bdd.html` e `.json` |
| 2. Fault Injection | `npm run fault` | saída do terminal (salve um print em `docs/evidencias/`) |
| 3. Desempenho | `npm start` em um terminal e, em outro, `npm run perf:10` e `npm run perf:30` | `tests/performance/results/resultado-10vu.json` e `resultado-30vu.json` |

Antes de cada experimento de desempenho, apague `agendafacil.db` e rode `npm run seed` (ou reinicie a API) para que as condições sejam equivalentes.

## Estrutura

```
src/                       código da API (app, rotas, repositórios, banco)
tests/bdd/features/        cenários .feature (Dado/Quando/Então)
tests/bdd/steps/           implementação dos passos
tests/fault-injection/     testes de injeção de falhas (Jest)
tests/performance/         script autocannon e resultados
docs/                      funcionalidades, regras de negócio e evidências
```

## Funcionalidades implementadas

Veja `docs/funcionalidades.md`.

## Regras de negócio

Veja `docs/regras-de-negocio.md`.
