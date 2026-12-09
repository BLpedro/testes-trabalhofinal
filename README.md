# AgendaFácil

API REST de agendamento de serviços, desenvolvida para o Trabalho Final de Teste de Software.

**Stack:** Node.js · Express · SQLite (better-sqlite3) · cucumber-js (BDD) · Jest + supertest (Fault Injection) · autocannon (desempenho)

## Pré-requisitos

- **Node.js 20 LTS ou 22 LTS** recomendado (`node -v`)
- **Git**

> **Nota sobre o `better-sqlite3` (módulo nativo C/C++):**
> O pacote `better-sqlite3` (`^11.0.0`) utiliza código nativo em C/C++ para acessar o SQLite. Nas versões **Node.js 20 LTS** e **22 LTS**, o `npm install` baixa o binário pré-compilado automaticamente, sem exigir compilação local.
>
> Caso utilize uma versão mais recente do Node.js (como **Node 24+**) para a qual não haja binário pré-compilado disponível, o `npm` tentará compilar o módulo localmente via `node-gyp`, exigindo as seguintes dependências de build:
> - **Windows:** [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) com a carga de trabalho **"Desenvolvimento para desktop com C++"** (*Desktop development with C++*, incluindo MSVC e Windows SDK) e **Python 3** no `PATH`.
> - **Linux (Debian/Ubuntu):** `python3`, `make` e `g++` (pacote `build-essential`).
> - **macOS:** Xcode Command Line Tools (`xcode-select --install`) e **Python 3**.
>
> Alternativamente, você pode executar o projeto via [Docker](#executando-com-containers-docker) sem precisar instalar essas ferramentas localmente.

## Instalação

```bash
npm install
```

## Executando a aplicação

```bash
npm start          # http://localhost:3000
```

O banco SQLite (`agendafacil.db`) é criado na primeira execução, com serviços iniciais.

## Endpoints

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/services` | RF01 - Consultar serviços |
| POST | `/appointments` | RF02 - Realizar agendamento |
| GET | `/appointments` | RF03 - Consultar agendamentos (`?status=`, `?data=`) |
| GET | `/appointments/{id}` | RF03 - Consultar um agendamento |
| PATCH | `/appointments/{id}/cancel` | RF04 - Cancelar agendamento |
| GET | `/appointments/availability?date=AAAA-MM-DD&serviceId=1` | RF05 - Disponibilidade de horários |

Detalhes, códigos de resposta e regras em `docs/funcionalidades.md` e `docs/regras-de-negocio.md`.

### Exemplos (curl)

```bash
# Serviços
curl http://localhost:3000/services

# Horários livres de um dia
curl "http://localhost:3000/appointments/availability?date=2026-12-20&serviceId=1"

# Agendar
curl -X POST http://localhost:3000/appointments \
  -H "Content-Type: application/json" \
  -d '{"clienteNome":"Maria","clienteContato":"maria@email.com","serviceId":1,"inicio":"2026-12-20T10:00"}'

# Repetir o comando acima retorna 409 (horário ocupado)

# Cancelar
curl -X PATCH http://localhost:3000/appointments/1/cancel
```

No Windows (PowerShell), use `curl.exe` ou o Postman.

## Executando os testes

**Forma recomendada e reproduzível: Docker Compose** (Node 20, ambiente idêntico ao validado). BDD e Fault Injection, com relatórios salvos em `docs/evidencias/`:

```bash
docker compose --profile test run --rm --name agendafacil-test tests
```

Desempenho via Docker: ver a seção "Executando com containers (Docker)".

### Execução local (npm)

O projeto foi validado com Node 20. Em Node 22, o `npm run bdd` pode falhar com o erro `isn't running (status: PENDING)` (carregamento duplo do cucumber). Contorno: definir `NODE_OPTIONS=--no-experimental-require-module` ou usar o Docker.

| Shell | Comando |
|---|---|
| bash | `NODE_OPTIONS=--no-experimental-require-module npm run bdd` |
| PowerShell | `$env:NODE_OPTIONS="--no-experimental-require-module"; npm run bdd` |

| Desafio | Comando local | Evidências geradas |
|---|---|---|
| 1. BDD | `npm run bdd` | `docs/evidencias/relatorio-bdd.html` e `.json` |
| 2. Fault Injection | `npm run fault` | saída do terminal (salve um print em `docs/evidencias/`) |
| 3. Desempenho | `npm start` em um terminal e, em outro, `npm run perf:10` e `npm run perf:30` (ou via Docker, ver abaixo) | `tests/performance/results/resultado-10vu.json` e `resultado-30vu.json`; análise em `docs/desempenho.md` |

### Preparando o teste de desempenho

Para que os dois experimentos tenham condições equivalentes, parta sempre do mesmo banco:

```bash
# 1. pare a API, apague o banco e crie 500 agendamentos de exemplo (a partir de amanhã)
rm agendafacil.db        # PowerShell: Remove-Item agendafacil.db
npm run seed:perf

# 2. suba a API
npm start

# 3. em outro terminal, rode o experimento A
npm run perf:10
# repita o passo 1 e rode o experimento B:
npm run perf:30
```

Por padrão, o endpoint testado é `/appointments/availability?date=<amanhã>&serviceId=1`, com a data calculada pelo script, igual nos dois experimentos. Para testar outro endpoint, defina `ENDPOINT` (no PowerShell: `$env:ENDPOINT="..."`).

### BDD

| Item | Local |
|---|---|
| Comando (recomendado) | `docker compose --profile test run --rm --name agendafacil-test tests npm run bdd` |
| Comando (local, Node 20) | `npm run bdd` (em Node 22, ver "Execução local (npm)") |
| Cenários (5) | `tests/bdd/features/` e descrição em `docs/cenarioDeTestesBDD.md` |
| Evidências | `docs/evidencias/relatorio-bdd.html`, `relatorio-bdd.json` e `bdd-saida.txt` |

## Executando com containers (Docker)

Pré-requisitos: Docker com Docker Compose v2 (`docker compose`).

```bash
# Subir a API em http://localhost:3000 (banco persistido no volume agendafacil_data)
docker compose up -d --build api

# Acompanhar logs ou verificar saúde
docker compose logs -f api
curl http://localhost:3000/health

# Executar testes de Fault Injection e BDD (relatórios salvos em docs/evidencias/)
docker compose --profile test run --rm --name agendafacil-test tests

# Executar testes de desempenho contra o container da API (resultados em tests/performance/results/)
docker compose exec -T api npm run seed:perf
docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:10
# para o experimento B, recrie o banco (docker compose down -v, up, seed:perf) e rode com perf:30
docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:30

# Parar e remover os containers (adicione -v para apagar o volume do banco)
docker compose down
```

Containers: `agendafacil-api` (API), `agendafacil-test` (testes) e `agendafacil-perf` (desempenho). O `docker compose run` ignora o `container_name` do compose, por isso o `--name` nos comandos acima.

Resultados e análise dos experimentos 10 x 30 usuários: `docs/desempenho.md` e `tests/performance/results/`.

## Estrutura

```
src/                       código da API
  routes/                  rotas HTTP
  services/                regras de negócio (RN01 a RN07)
  repositories/            acesso ao banco
  utils/datetime.js        tratamento de datas
tests/bdd/features/        cenários .feature (Dado/Quando/Então)
tests/bdd/steps/           implementação dos passos
tests/fault-injection/     testes de injeção de falhas (Jest)
tests/performance/         script autocannon e resultados
docs/                      funcionalidades, regras de negócio, desempenho e evidências
```
