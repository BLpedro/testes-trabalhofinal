# Relatório de Fault Injection

## 1. Objetivo

Avaliar como o AgendaFácil se comporta quando falhas são introduzidas durante o processamento: se responde de forma controlada, se preserva as regras de negócio e se mantém os dados consistentes.

**Ferramentas:** Jest (`jest.spyOn`) para injetar as falhas, supertest para chamar a API e SQLite em memória, recriado a cada teste.

**Código:** [`tests/fault-injection/services.test.js`](../tests/fault-injection/services.test.js)

## 2. Pontos de injeção

As falhas são injetadas na camada de acesso a dados (repositórios), substituindo a função real por uma que lança uma exceção ou devolve um resultado inesperado.

| Funcionalidade | Ponto de injeção | O que a função faz | Cenários |
|---|---|---|---|
| RF01 - Consultar serviços (`GET /services`) | `serviceRepository.listServices` | Lê os serviços no banco | A, B |
| RF04 - Cancelar agendamento (`PATCH /appointments/{id}/cancel`) | `appointmentRepository.findById`, 1ª chamada | Busca o agendamento antes de cancelar | 1, 1.2 |
| RF04 | `appointmentRepository.updateStatus` | Grava o status `CANCELADO` | 2, 2.1, 2.2 |
| RF04 | `appointmentRepository.findById`, 2ª chamada | Relê o agendamento depois da gravação | 3, 3.1 |

No RF04, a busca, a gravação e a releitura acontecem dentro de uma única transação (`appointmentService.cancel`).

Uma falha **transitória** ocorre só uma vez, e a tentativa seguinte usa a função real. Uma falha **persistente** se repete em todas as tentativas.

## 3. Cenários

### RF01 - Consultar serviços

| Cenário | Falha injetada | Comportamento esperado |
|---|---|---|
| A | Exceção `SQLITE_IOERR` (erro de disco), persistente | Responder 500 com mensagem genérica, sem expor detalhes internos |
| B | Exceção `SQLITE_BUSY` (banco bloqueado), transitória | Responder 500 na falha e 200 com a lista de serviços na chamada seguinte |

### RF04 - Cancelar agendamento

Cada teste começa com um agendamento `ATIVO`.

| Cenário | Ponto | Falha injetada | Comportamento esperado |
|---|---|---|---|
| 1 | `findById` (1ª) | `SQLITE_BUSY`, transitória | 500 sem tentar gravar; agendamento continua ativo; a nova tentativa cancela |
| 1.2 | `findById` (1ª) | `SQLITE_IOERR`, persistente | 500 em todas as tentativas, sem tentar gravar; agendamento continua ativo |
| 2 | `updateStatus` | `SQLITE_BUSY`, transitória | 500; agendamento continua ativo; a nova tentativa cancela |
| 2.1 | `updateStatus` | `SQLITE_IOERR`, persistente | 500 em todas as tentativas; agendamento continua ativo |
| 2.2 | `updateStatus` | Falha silenciosa: retorna 0 linhas alteradas, sem exceção, uma vez | 500 em vez de um falso sucesso; agendamento continua ativo; a nova tentativa cancela |
| 3 | `findById` (2ª) | `SQLITE_IOERR` depois da gravação, transitória | 500 e rollback da gravação; a nova tentativa cancela |
| 3.1 | `findById` (2ª) | `SQLITE_IOERR` depois da gravação, persistente | 500 e rollback em todas as tentativas |

## 4. Resultados

**Execução:** 09/12/2026, com Node.js v20.20.2. **Total:** 9 cenários, 9 passaram e 0 falharam.

Os 9 cenários passaram, ou seja, o comportamento observado foi igual ao esperado.

Em todas as falhas, a API respondeu:

```
HTTP 500
{ "erro": "Erro interno. Tente novamente mais tarde." }
```

A consistência dos dados no RF04 foi verificada de duas formas: pelo status gravado no banco (consulta SQL direta) e pelo endpoint de disponibilidade.

| Cenário | Resposta na falha | Status no banco após a falha | Horário das 10:00 | Nova tentativa |
|---|---|---|---|---|
| A | 500, sem detalhes internos | Não se aplica (somente leitura) | Não se aplica | Não testada |
| B | 500 | Não se aplica (somente leitura) | Não se aplica | 200, lista retornada |
| 1 | 500 | `ATIVO` | Ocupado | 200, `CANCELADO`, horário liberado |
| 1.2 | 500 (duas vezes) | `ATIVO` | Ocupado | Continua falhando |
| 2 | 500 | `ATIVO` | Ocupado | 200, `CANCELADO`, horário liberado |
| 2.1 | 500 (duas vezes) | `ATIVO` | Ocupado | Continua falhando |
| 2.2 | 500 | `ATIVO` | Ocupado | 200, `CANCELADO`, horário liberado |
| 3 | 500 | `ATIVO` (gravação desfeita) | Ocupado | 200, `CANCELADO`, horário liberado |
| 3.1 | 500 (duas vezes) | `ATIVO` (gravação desfeita) | Ocupado | Continua falhando |

### Evidências da execução

As linhas no início de cada print são as falhas injetadas, como foram registradas no log da API. Abaixo delas está o resultado de cada cenário.

**RF01 - Consultar serviços (cenários A e B)**

![Execução dos cenários de RF01](evidencias/prints/01-rf01-consultar-servicos.png)

**RF04 - Cancelar agendamento (cenários 1 a 3.1)**

![Execução dos cenários de RF04](evidencias/prints/02-rf04-cancelar-agendamento.png)

**Execução completa (9 cenários)**

![Execução completa dos testes de Fault Injection](evidencias/prints/03-execucao-completa.png)

Nos dois primeiros prints, os cenários do outro grupo aparecem como `skipped` porque a execução foi filtrada por funcionalidade.

## 5. Análise do comportamento

- **Erros controlados.** Um tratador central ([`src/app.js`](../src/app.js)) transforma exceções inesperadas em uma resposta genérica. A mensagem do banco fica apenas no log do servidor.
- **A aplicação não cai.** Depois de uma falha transitória, a requisição seguinte é atendida normalmente, sem reiniciar o servidor.
- **A transação garante a consistência.** Os cenários 3 e 3.1 são os mais relevantes: a gravação chega a ser executada, a falha ocorre logo depois e o banco desfaz a alteração. Sem a transação, o agendamento ficaria cancelado enquanto o cliente receberia um erro.
- **Falhas silenciosas são detectadas.** No cenário 2.2 nenhuma exceção é lançada, mas o serviço confere quantas linhas foram alteradas e não confirma um cancelamento que não aconteceu.
- **Regras de negócio preservadas.** Um cancelamento que falhou não libera o horário (RN06), e o agendamento continua podendo ser cancelado depois (RN05).

## 6. Limitações dos testes

- As falhas são simuladas com mocks nos repositórios. Não foi testada uma falha real do SQLite, como disco cheio ou arquivo bloqueado por outro processo.
- Só RF01 e RF04 foram cobertos. A criação de agendamento (RF02), que também usa transação, não tem cenário de falha.
- Não há cenário de lentidão ou timeout.
- Nos cenários 2, 2.1 e 2.2 a função de gravação é substituída, então nada chega a ser escrito. O rollback em si é exercitado apenas nos cenários 3 e 3.1.

## 7. Melhorias possíveis

| Problema observado | Melhoria proposta |
|---|---|
| Banco ocupado (`SQLITE_BUSY`) e erro de disco geram a mesma resposta 500 | Responder 503 com o cabeçalho `Retry-After` em falhas temporárias |
| O cliente precisa repetir a requisição manualmente | Fazer retentativa automática, com intervalo crescente, em falhas transitórias |
| O log registra só a mensagem do erro | Registrar também stack trace, rota, data e um identificador da requisição |
| Falhas persistentes só são percebidas quando um usuário recebe erro | Fazer o `/health` consultar o banco, já que hoje ele responde `ok` sem verificar |
| RF02 sem cobertura | Adicionar um cenário com exceção em `appointmentRepository.insert` |

## 8. Evidências e reprodução

| Arquivo | Conteúdo |
|---|---|
| [`evidencias/prints/`](evidencias/prints/) | Prints do terminal: RF01, RF04 e execução completa |
| [`evidencias/fault-saida.txt`](evidencias/fault-saida.txt) | Saída do terminal em texto, com cada falha registrada pela API |
| [`evidencias/relatorio-fault.md`](evidencias/relatorio-fault.md) | Resumo em tabela, com o resultado de cada cenário |

Para executar os testes, na raiz do projeto:

```bash
docker compose --profile test build tests

# Saída no terminal, como nos prints (use -t "GET /services" ou -t "RF04" para filtrar)
docker compose --profile test run --rm tests npx jest --runInBand --verbose --setupFilesAfterEnv="<rootDir>/tests/fault-injection/relatorio/log-limpo.js"

# Gera fault-saida.txt e relatorio-fault.md
docker compose --profile test run --rm -T tests npm run fault:report 2>&1 | tee docs/evidencias/fault-saida.txt
```

Sem Docker, com Node 20: `npm install` e depois `npm run fault`.

A saída de uma linha por falha e o `relatorio-fault.md` vêm de dois scripts auxiliares em [`tests/fault-injection/relatorio/`](../tests/fault-injection/relatorio/README.md). Eles só formatam a saída e não alteram os testes.
