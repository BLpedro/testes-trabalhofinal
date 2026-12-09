# Cenários de teste de Fault Injection

Cenários automatizados com Jest e Supertest, executados contra a API real com banco SQLite em memória (um banco novo por teste). A falha é injetada com `jest.spyOn` na camada de repositório (mock que lança exceção ou retorna valor inesperado), e os mocks são restaurados ao final de cada teste com `jest.restoreAllMocks()`.

## Tipos de falha injetada

| Tipo | Como é injetado | O que simula |
|---|---|---|
| Transitória | `mockImplementationOnce(() => { throw ... })` com `SQLITE_BUSY` (cenário 3: `SQLITE_IOERR`) | Falha passageira, como banco temporariamente travado: só uma chamada falha (a 1ª; no cenário 3, a 2ª), as demais usam a implementação real |
| Persistente | `mockImplementation(() => { throw ... })` com `SQLITE_IOERR` | Erro de disco: toda chamada falha (no cenário 3.1, só as chamadas pares de `findById`) |
| Silenciosa | `mockReturnValueOnce(0)` | A função não lança erro, mas informa 0 linhas afetadas |

## Resumo

| # | Cenário | Tipo de falha | Ponto de injeção | Requisito | Regras de negócio | Arquivo de origem |
|---|---|---|---|---|---|---|
| A | Falha de acesso ao banco ao listar serviços | Persistente | `serviceRepository.listServices` | RF01 | - | `tests/fault-injection/services.test.js` |
| B | Banco indisponível e recuperação ao listar serviços | Transitória | `serviceRepository.listServices` | RF01 | - | `tests/fault-injection/services.test.js` |
| 1 | Falha transitória na 1ª chamada de `findById` | Transitória | `appointmentRepository.findById` (1ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 1.2 | Falha persistente em todas as chamadas de `findById` | Persistente | `appointmentRepository.findById` (todas as chamadas) | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 2 | Falha transitória no `updateStatus` | Transitória | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 2.1 | Falha persistente no `updateStatus` | Persistente | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 2.2 | Falha silenciosa no `updateStatus` (0 linhas afetadas) | Silenciosa | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 3 | Falha transitória (`SQLITE_IOERR`) na 2ª chamada de `findById` | Transitória | `appointmentRepository.findById` (2ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |
| 3.1 | Falha persistente nas chamadas pares de `findById` | Persistente | `appointmentRepository.findById` (chamadas pares: a 2ª de cada tentativa) | RF04 | RN05, RN06 | `tests/fault-injection/services.test.js` |

## Verificações reutilizadas nos cenários de cancelamento

- **Erro controlado:** status 500, campo `erro` presente e corpo da resposta sem `SQLITE`, `stack` ou `at `.
- **Agendamento ativo e horário ocupado:** o status no banco continua `ATIVO` e o horário continua fora de `horariosDisponiveis`.
- **Agendamento cancelado e horário livre:** resposta 200 com status `CANCELADO`, status no banco `CANCELADO` e o horário volta a aparecer em `horariosDisponiveis`.


Local:

```bash
npm run fault
```

Docker:

```bash
docker compose --profile test run --rm --name agendafacil-test tests npm run fault
```

