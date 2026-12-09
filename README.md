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

| Desafio | Comando | Evidências geradas |
|---|---|---|
| 1. BDD | `npm run bdd` | `docs/evidencias/relatorio-bdd.html` e `.json` |
| 2. Fault Injection | `npm run fault` | saída do terminal (salve um print em `docs/evidencias/`) |
| 3. Desempenho | `npm start` em um terminal e, em outro, `npm run perf:10` e `npm run perf:30` | `tests/performance/results/resultado-10vu.json` e `resultado-30vu.json` |

### Preparando o teste de desempenho

Para que os dois experimentos tenham condições equivalentes, parta sempre do mesmo banco:

```bash
# 1. pare a API, apague o banco e crie 500 agendamentos de exemplo (a partir de amanhã)
rm agendafacil.db        # PowerShell: Remove-Item agendafacil.db
npm run seed:perf

# 2. suba a API
npm start

# 3. em outro terminal, rode o experimento com um endpoint (use uma data com agendamentos)
ENDPOINT="/appointments/availability?date=AAAA-MM-DD&serviceId=1" npm run perf:10
# repita o passo 1 e rode:
ENDPOINT="/appointments/availability?date=AAAA-MM-DD&serviceId=1" npm run perf:30
```

O `seed:perf` informa o intervalo de datas criado. No PowerShell, defina a variável antes: `$env:ENDPOINT="..."`.

## Executando com containers (Docker)

Pré-requisitos: Docker com Docker Compose v2 (`docker compose`).

```bash
# Subir a API em http://localhost:3000 (banco persistido no volume agendafacil_data)
docker compose up -d --build api

# Acompanhar logs ou verificar saúde
docker compose logs -f api
curl http://localhost:3000/health

# Executar testes de Fault Injection e BDD (relatórios salvos em docs/evidencias/)
docker compose --profile test run --rm tests

# Executar testes de desempenho contra o container da API (resultados em tests/performance/results/)
docker compose exec api npm run seed:perf
docker compose --profile perf run --rm perf npm run perf:10
docker compose --profile perf run --rm perf npm run perf:30

# Parar e remover os containers (adicione -v para apagar o volume do banco)
docker compose down
```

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
docs/                      funcionalidades, regras de negócio e evidências
```
