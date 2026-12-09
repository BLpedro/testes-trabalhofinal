# AgendaFácil

## Integrantes

- Brenda Evers
- Joana Iuna de Morais
- Lucas Carvalho Peres
- Marco Antonio Miranda Ferreira
- Pedro Augusto Ferreira de Paula
- Pedro Barros Lemos
## 1. Visão geral

API REST de agendamento de serviços, desenvolvida para o Trabalho Final de Teste de Software. Permite consultar serviços, agendar, consultar, cancelar e ver a disponibilidade de horários.

| Item | Tecnologia |
|---|---|
| API | Node.js, Express |
| Banco de dados | SQLite (`better-sqlite3`) |
| BDD | cucumber-js |
| Fault Injection | Jest, supertest |
| Desempenho | autocannon |
| Execução em container | Docker, Docker Compose |

## 2. Pré-requisitos

Escolha um dos caminhos. O caminho Docker é o recomendado: o ambiente (Node 20) é idêntico ao validado e a imagem já inclui as ferramentas de build do módulo nativo.

| | Caminho Docker | Caminho local |
|---|---|---|
| Requisitos | Docker com Docker Compose v2 | Node.js 20+, npm e Git |
| Verificar | `docker compose version` | `node -v` e `npm -v` |
| Instalação de dependências | Automática, na construção da imagem | `npm install` |
| Observação | Rode todos os comandos na raiz do projeto | Validado com Node 20. Em Node 22, ver [seção 6](#6-solução-de-problemas) |

O `better-sqlite3` é um módulo nativo. Na instalação, ele tenta baixar um binário pré-compilado e, se não houver um para o seu Node, compila o módulo localmente. A compilação exige:

- **Windows:** Visual Studio Build Tools com a carga "Desenvolvimento para desktop com C++" e Python 3 no `PATH`.
- **Linux (Debian/Ubuntu):** pacote `build-essential` e `python3`.
- **macOS:** Xcode Command Line Tools (`xcode-select --install`) e Python 3.

## 3. Executando a aplicação

### 3.1 Com Docker

Passo 1. No terminal, na raiz do projeto, construa e suba a API:

```bash
docker compose up -d --build api
```

Resultado: o container `agendafacil-api` fica ativo em `http://localhost:3000`. O banco é persistido no volume `agendafacil_data`.

Passo 2. Verifique a saúde da API:

```bash
curl http://localhost:3000/health
```

Resultado: `{"status":"ok"}`. No PowerShell, use `curl.exe` (ver [seção 6](#6-solução-de-problemas)).

Passo 3. Para acompanhar os logs:

```bash
docker compose logs -f api
```

Passo 4. Para parar e remover os containers, mantendo o banco:

```bash
docker compose down
```

Para apagar também o volume do banco:

```bash
docker compose down -v
```

### 3.2 Localmente

Passo 1. Instale as dependências, uma vez:

```bash
npm install
```

Passo 2. Suba a API:

```bash
npm start
```

Resultado: a mensagem `AgendaFácil rodando em http://localhost:3000`. O arquivo `agendafacil.db` é criado na raiz do projeto, com os serviços iniciais. Pare a API com `Ctrl+C`.

## 4. Endpoints e exemplos de uso

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/health` | Verificação de saúde |
| GET | `/services` | RF01 - Consultar serviços |
| POST | `/appointments` | RF02 - Realizar agendamento |
| GET | `/appointments` | RF03 - Consultar agendamentos (`?status=`, `?data=`) |
| GET | `/appointments/{id}` | RF03 - Consultar um agendamento |
| PATCH | `/appointments/{id}/cancel` | RF04 - Cancelar agendamento |
| GET | `/appointments/availability?date=AAAA-MM-DD&serviceId=1` | RF05 - Disponibilidade de horários |

Detalhes, códigos de resposta e regras: [docs/funcionalidades.md](docs/funcionalidades.md) e [docs/regras-de-negocio.md](docs/regras-de-negocio.md).

### Documentação interativa (Swagger)

Com a API no ar, acesse [http://localhost:3000/docs](http://localhost:3000/docs). Funciona tanto com Docker quanto localmente. A especificação OpenAPI em JSON fica em `http://localhost:3000/docs.json`.

### curl (bash)

Listar serviços:

```bash
curl http://localhost:3000/services
```

Consultar horários livres de um dia:

```bash
curl "http://localhost:3000/appointments/availability?date=2026-12-20&serviceId=1"
```

Agendar:

```bash
curl -X POST http://localhost:3000/appointments -H "Content-Type: application/json" -d '{"clienteNome":"Maria","clienteContato":"maria@email.com","serviceId":1,"inicio":"2026-12-20T10:00"}'
```

Repetir o comando acima retorna 409 (horário ocupado).

Cancelar:

```bash
curl -X PATCH http://localhost:3000/appointments/1/cancel
```

### PowerShell

No PowerShell, `curl` é um alias de `Invoke-WebRequest`. Use `curl.exe` ou `Invoke-RestMethod`.

Listar serviços:

```powershell
Invoke-RestMethod http://localhost:3000/services
```

Consultar horários livres de um dia:

```powershell
Invoke-RestMethod "http://localhost:3000/appointments/availability?date=2026-12-20&serviceId=1"
```

Agendar:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/appointments -ContentType "application/json" -Body '{"clienteNome":"Maria","clienteContato":"maria@email.com","serviceId":1,"inicio":"2026-12-20T10:00"}'
```

Cancelar:

```powershell
Invoke-RestMethod -Method Patch -Uri http://localhost:3000/appointments/1/cancel
```

## 5. Executando os testes

### 5.1 Resumo

| Desafio | Comando Docker | Comando local | Evidências |
|---|---|---|---|
| BDD | `docker compose --profile test run --rm --name agendafacil-test tests npm run bdd` | `npm run bdd` | `docs/evidencias/relatorio-bdd.html` e `relatorio-bdd.json` |
| Fault Injection | `docker compose --profile test run --rm --name agendafacil-test tests npm run fault` | `npm run fault` | `docs/evidencias/fault-injection-saida.txt` |
| BDD + Fault Injection | `docker compose --profile test run --rm --name agendafacil-test tests` | `npm run fault` e depois `npm run bdd` | As mesmas das duas linhas acima |
| Desempenho | Ver [5.4](#54-desempenho) | Ver [5.4](#54-desempenho) | `tests/performance/results/resultado-10vu.json` e `resultado-30vu.json`; análise em [docs/desempenho.md](docs/desempenho.md) |

Os testes de BDD e Fault Injection não precisam da API em execução: cada um cria seu próprio banco em memória. Os testes de desempenho precisam da API.

### 5.2 BDD

Os cenários ficam em `tests/bdd/features/` e estão descritos em [docs/cenarioDeTestesBDD.md](docs/cenarioDeTestesBDD.md).

#### Docker

Passo 1. No terminal, na raiz do projeto, execute:

```bash
docker compose --profile test run --rm --name agendafacil-test tests npm run bdd
```

Resultado: o Compose constrói a imagem de teste (a primeira vez demora), executa os cenários e remove o container. O terminal mostra o resumo de cenários e passos.

Passo 2. Abra os relatórios gerados em `docs/evidencias/`: `relatorio-bdd.html` (no navegador) e `relatorio-bdd.json`. A pasta é compartilhada com o container por volume.

#### Local

Passo 1. Instale as dependências, se ainda não instalou:

```bash
npm install
```

Passo 2. Execute os cenários:

```bash
npm run bdd
```

Resultado: o terminal mostra o resumo de cenários e passos, e os relatórios `relatorio-bdd.html` e `relatorio-bdd.json` são gravados em `docs/evidencias/`.

Em Node 22, se aparecer `isn't running (status: PENDING)`, aplique o contorno da [seção 6](#6-solução-de-problemas).

### 5.3 Fault Injection

Os testes usam `jest.spyOn` para injetar falhas na camada de repositório e verificar como a API reage. Eles ficam em `tests/fault-injection/` e estão descritos em [docs/cenariosDeInjecaoDeFalhas.md](docs/cenariosDeInjecaoDeFalhas.md).

| Cenário | Funcionalidade | Ponto de injeção | Falha injetada | Comportamento esperado |
|---|---|---|---|---|
| A | RF01 - Consultar serviços | `serviceRepository.listServices` | Persistente: lança `SQLITE_IOERR` | Erro 500 controlado, sem vazar detalhes internos |
| B | RF01 - Consultar serviços | `serviceRepository.listServices` | Transitória: lança `SQLITE_BUSY` na 1ª chamada | Erro 500 na primeira requisição e resposta 200 com os serviços na seguinte |
| 1 | RF04 - Cancelar agendamento | `appointmentRepository.findById` | Transitória: lança `SQLITE_BUSY` na 1ª chamada | Erro controlado, agendamento continua `ATIVO` e a retentativa cancela |
| 1.2 | RF04 - Cancelar agendamento | `appointmentRepository.findById` | Persistente: lança `SQLITE_IOERR` em toda chamada | Erro controlado nas duas tentativas e agendamento continua `ATIVO` |
| 2 | RF04 - Cancelar agendamento | `appointmentRepository.updateStatus` | Transitória: lança `SQLITE_BUSY` na 1ª chamada | Erro controlado, agendamento continua `ATIVO` e a retentativa cancela |
| 2.1 | RF04 - Cancelar agendamento | `appointmentRepository.updateStatus` | Persistente: lança `SQLITE_IOERR` em toda chamada | Erro controlado nas duas tentativas e horário continua ocupado |
| 2.2 | RF04 - Cancelar agendamento | `appointmentRepository.updateStatus` | Silenciosa: retorna 0 linhas afetadas na 1ª chamada | Erro controlado, agendamento continua `ATIVO` e a retentativa cancela |
| 3 | RF04 - Cancelar agendamento | `appointmentRepository.findById` | Transitória: lança `SQLITE_IOERR` na 2ª chamada | Erro controlado, rollback para `ATIVO` e a retentativa cancela |
| 3.1 | RF04 - Cancelar agendamento | `appointmentRepository.findById` | Persistente: lança `SQLITE_IOERR` na 2ª chamada de cada tentativa | Erro controlado e rollback para `ATIVO` nas duas tentativas |

Erro controlado é uma resposta 500 com o campo `erro`, sem `SQLITE` nem stack trace.

#### Docker

Passo 1. No terminal, na raiz do projeto, execute:

```bash
docker compose --profile test run --rm --name agendafacil-test tests npm run fault
```

Resultado: o Compose constrói a imagem de teste, se necessário, executa os testes e remove o container. Os 9 testes passam.

#### Local

Passo 1. Instale as dependências, se ainda não instalou:

```bash
npm install
```

Passo 2. Execute os testes:

```bash
npm run fault
```

Resultado: os 9 testes passam.

#### Evidência

A saída da execução fica registrada em `docs/evidencias/fault-injection-saida.txt`. As linhas `[erro] SQLITE_IOERR` e `[erro] SQLITE_BUSY` no meio da saída são as falhas injetadas de propósito e tratadas pela API, não falhas dos testes.

Para gerar o arquivo novamente, no PowerShell, na raiz do projeto:

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
cmd /c "docker compose --profile test run --rm -T --name agendafacil-test tests npm run fault 2>&1" | Tee-Object -FilePath docs/evidencias/fault-injection-saida.txt
```

### 5.4 Desempenho

Dois experimentos medem o mesmo endpoint com cargas diferentes: A com 10 usuários virtuais e B com 30, cada um por 60 segundos. Para que sejam comparáveis, cada experimento parte de um banco recém-criado e semeado com 500 agendamentos (a partir de amanhã).

Por padrão, o endpoint testado é `/appointments/availability?date=<amanhã>&serviceId=1`, com a data calculada pelo script. Para trocar, veja [Trocar o endpoint](#trocar-o-endpoint-endpoint).

#### Docker

Use um único terminal, na raiz do projeto.

Experimento A:

1. Remova os containers e o volume do banco. Isso garante um banco limpo, como no caminho local:

```bash
docker compose down -v
```

2. Suba a API:

```bash
docker compose up -d --build api
```

3. Semeie o banco com 500 agendamentos:

```bash
docker compose exec -T api npm run seed:perf
```

Resultado: a mensagem `500 agendamentos criados de AAAA-MM-DD a AAAA-MM-DD.`

4. Rode o experimento A (10 usuários, 60 s):

```bash
docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:10
```

Resultado: tabela com tempo médio, p95, requisições por segundo e taxa de erros. O arquivo `tests/performance/results/resultado-10vu.json` é gravado.

Experimento B, em banco recriado:

5. Remova os containers e o volume do banco:

```bash
docker compose down -v
```

6. Suba a API novamente:

```bash
docker compose up -d --build api
```

7. Semeie o banco novamente:

```bash
docker compose exec -T api npm run seed:perf
```

8. Rode o experimento B (30 usuários, 60 s):

```bash
docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:30
```

Resultado: o arquivo `tests/performance/results/resultado-30vu.json` é gravado.

9. Ao terminar, encerre os containers:

```bash
docker compose down
```

#### Local

Use dois terminais, ambos na raiz do projeto: o terminal 1 mantém a API e o terminal 2 executa semente e experimentos.

Experimento A:

1. No terminal 1, garanta que não há banco antigo.

bash:

```bash
rm -f agendafacil.db
```

PowerShell:

```powershell
Remove-Item agendafacil.db -ErrorAction SilentlyContinue
```

2. No terminal 1, suba a API:

```bash
npm start
```

Resultado: `AgendaFácil rodando em http://localhost:3000`. Deixe esse terminal aberto.

3. No terminal 2, semeie o banco com 500 agendamentos:

```bash
npm run seed:perf
```

Resultado: a mensagem `500 agendamentos criados de AAAA-MM-DD a AAAA-MM-DD.`

4. No terminal 2, rode o experimento A (10 usuários, 60 s):

```bash
npm run perf:10
```

Resultado: tabela com tempo médio, p95, requisições por segundo e taxa de erros. O arquivo `tests/performance/results/resultado-10vu.json` é gravado.

Experimento B, em banco recriado:

5. No terminal 1, pare a API com `Ctrl+C`.

6. Apague o banco (comando do passo 1).

7. No terminal 1, suba a API novamente com `npm start`.

8. No terminal 2, semeie novamente:

```bash
npm run seed:perf
```

9. No terminal 2, rode o experimento B (30 usuários, 60 s):

```bash
npm run perf:30
```

Resultado: o arquivo `tests/performance/results/resultado-30vu.json` é gravado.

#### Trocar o endpoint (ENDPOINT)

A variável `ENDPOINT` recebe o caminho com a query string, começando por `/`. Use o mesmo valor nos dois experimentos.

Docker, bash:

```bash
ENDPOINT="/services" docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:10
```

Docker, PowerShell:

```powershell
$env:ENDPOINT="/services"; docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:10
```

Local, bash:

```bash
ENDPOINT="/services" npm run perf:10
```

Local, PowerShell:

```powershell
$env:ENDPOINT="/services"; npm run perf:10
```

No PowerShell, a variável vale até o fim da sessão. Para voltar ao endpoint padrão:

```powershell
Remove-Item Env:ENDPOINT
```

## 6. Solução de problemas

| Sintoma | Causa | Solução |
|---|---|---|
| `npm run bdd` falha com `isn't running (status: PENDING)` | Node 22: carregamento duplo do cucumber. O projeto foi validado com Node 20 | Usar Docker ou aplicar o contorno abaixo (bash ou PowerShell) |
| `npm install` tenta compilar o `better-sqlite3` e falha | Não há binário pré-compilado para a sua versão do Node, e faltam as ferramentas de build | Instalar as ferramentas de build da [seção 2](#2-pré-requisitos), usar Node 20 ou usar Docker |
| Porta 3000 ocupada (`EADDRINUSE` ou erro ao publicar a porta) | Outra API, local ou em container, usa a porta | Encerrar o outro processo. Local: definir `PORT` (bash: `PORT=3001 npm start`; PowerShell: `$env:PORT="3001"; npm start`). Docker: definir `PORT` no terminal antes do `docker compose up`, que muda só a porta do host (acesse `http://localhost:3001`) |
| `Conflict. The container name "/agendafacil-test" is already in use` (ou `agendafacil-perf`) | Execução anterior interrompida deixou o container | Remover com `docker rm -f agendafacil-test` (ou `agendafacil-perf`) e rodar de novo |
| Experimento de desempenho com resultados diferentes ou disponibilidade vazia | Volume do banco mantém dados antigos (a semente soma 500 agendamentos a cada execução) | Docker: `docker compose down -v`, subir a API e semear. Local: apagar `agendafacil.db`. Ver [5.4](#54-desempenho) |
| `curl` no PowerShell pede parâmetros ou retorna erro de cabeçalho | `curl` é alias de `Invoke-WebRequest` | Usar `curl.exe` ou `Invoke-RestMethod` ([seção 4](#4-endpoints-e-exemplos-de-uso)) |
| `rm agendafacil.db` não funciona no PowerShell | Sintaxe de bash | Usar `Remove-Item agendafacil.db` |
| `VAR=valor comando` não funciona no PowerShell | Sintaxe de bash | Usar `$env:VAR="valor"; comando` |

Contorno do Node 22, bash:

```bash
NODE_OPTIONS=--no-experimental-require-module npm run bdd
```

Contorno do Node 22, PowerShell:

```powershell
$env:NODE_OPTIONS="--no-experimental-require-module"; npm run bdd
```

Remover um container preso:

```bash
docker rm -f agendafacil-test
```

## 7. Estrutura do projeto

```
src/                        código da API
  routes/                   rotas HTTP
  services/                 regras de negócio (RN01 a RN07)
  repositories/             acesso ao banco
  utils/datetime.js         tratamento de datas
  docs/openapi.js           especificação OpenAPI (Swagger)
  seed.js                   semente de serviços e agendamentos
tests/
  bdd/features/             cenários .feature (Dado/Quando/Então)
  bdd/steps/                implementação dos passos
  fault-injection/          testes de injeção de falhas (Jest)
  performance/              script autocannon (run.js)
  performance/results/      resultados dos experimentos (JSON)
docs/                       documentação do projeto
  cenariosDeInjecaoDeFalhas.md  cenários de Fault Injection
  evidencias/               relatórios do BDD (HTML e JSON) e fault-injection-saida.txt
compose.yaml                serviços api, tests (perfil test) e perf (perfil perf)
Dockerfile                  imagens de produção (API) e de teste
cucumber.js                 configuração do BDD e dos relatórios
```

Containers: `agendafacil-api` (API), `agendafacil-test` (BDD e Fault Injection) e `agendafacil-perf` (desempenho). O `docker compose run` ignora o `container_name` do compose, por isso o `--name` nos comandos.

## 8. Documentação do projeto

| Documento | Conteúdo |
|---|---|
| [docs/funcionalidades.md](docs/funcionalidades.md) | Requisitos funcionais e códigos de resposta |
| [docs/regras-de-negocio.md](docs/regras-de-negocio.md) | Regras de negócio |
| [docs/cenarioDeTestesBDD.md](docs/cenarioDeTestesBDD.md) | Cenários de BDD |
| [docs/desempenho.md](docs/desempenho.md) | Experimentos de desempenho e análise |
| [docs/cenariosDeInjecaoDeFalhas.md](docs/cenariosDeInjecaoDeFalhas.md) | Cenários de Fault Injection, tipos de falha e verificações |
| [Swagger](http://localhost:3000/docs) | Documentação interativa da API (requer a API em execução) |

## 9. Integrantes

- Brenda Evers
- Joana Iuna de Morais
- Lucas Carvalho Peres
- Marco Antonio Miranda Ferreira
- Pedro Augusto Ferreira de Paula
- Pedro Barros Lemos
