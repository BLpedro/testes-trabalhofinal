# Cenários de teste de Fault Injection

Cenários automatizados com Jest e Supertest, executados contra a API real com banco SQLite em memória (um banco novo por teste). A falha é injetada com `jest.spyOn` na camada de repositório (mock que lança exceção ou retorna valor inesperado), e os mocks são restaurados ao final de cada teste com `jest.restoreAllMocks()`.

## Tipos de falha injetada

| Tipo | Como é injetado | O que simula |
|---|---|---|
| Transitória | `mockImplementationOnce(() => { throw ... })` com `SQLITE_BUSY` | Banco temporariamente travado: só a 1ª chamada falha, as seguintes usam a implementação real |
| Persistente | `mockImplementation(() => { throw ... })` com `SQLITE_IOERR` | Erro de disco: toda chamada falha |
| Silenciosa | `mockReturnValueOnce(0)` | A função não lança erro, mas informa 0 linhas afetadas |

## Resumo

| # | Cenário | Tipo de falha | Ponto de injeção | Requisito | Regras de negócio | Arquivo de origem |
|---|---|---|---|---|---|---|
| A | Falha de acesso ao banco ao listar serviços | Persistente | `serviceRepository.listServices` | RF01 | - | `tests/fault-injection/fault-injection.test.js` |
| B | Banco indisponível e recuperação ao listar serviços | Transitória | `serviceRepository.listServices` | RF01 | - | `tests/fault-injection/fault-injection.test.js` |
| 1 | Falha transitória na 1ª chamada de `findById` | Transitória | `appointmentRepository.findById` (1ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 1.2 | Falha persistente na 1ª chamada de `findById` | Persistente | `appointmentRepository.findById` (1ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 2 | Falha transitória no `updateStatus` | Transitória | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 2.1 | Falha persistente no `updateStatus` | Persistente | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 2.2 | Falha silenciosa no `updateStatus` (0 linhas afetadas) | Silenciosa | `appointmentRepository.updateStatus` | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 3 | Falha transitória na 2ª chamada de `findById` | Transitória | `appointmentRepository.findById` (2ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |
| 3.1 | Falha persistente na 2ª chamada de `findById` | Persistente | `appointmentRepository.findById` (2ª chamada) | RF04 | RN05, RN06 | `tests/fault-injection/fault-injection.test.js` |

## Verificações reutilizadas nos cenários de cancelamento

- **Erro controlado:** status 500, campo `erro` presente e corpo da resposta sem `SQLITE`, `stack` ou `at `.
- **Agendamento ativo e horário ocupado:** o status no banco continua `ATIVO` e o horário continua fora de `horariosDisponiveis`.
- **Agendamento cancelado e horário livre:** resposta 200 com status `CANCELADO`, status no banco `CANCELADO` e o horário volta a aparecer em `horariosDisponiveis`.


```bash
npx jest tests/fault-injection
```

