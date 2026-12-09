# Evidência de execução - Fault Injection

- **Data:** 09/12/2026, 17:19:27
- **Node.js:** v20.20.2
- **Total:** 9 | **Passaram:** 9 | **Falharam:** 0

## Fault Injection - GET /services

| Cenário | Resultado | Tempo |
|---|---|---|
| Cenário A: falha de acesso ao banco -> erro controlado, sem vazar detalhes | ✅ Passou | 43 ms |
| Cenário B: banco indisponível, mas a aplicação se recupera depois da falha | ✅ Passou | 7 ms |

## Fault Injection - PATCH /appointments/:id/cancel (RF04)

| Cenário | Resultado | Tempo |
|---|---|---|
| Cenário 1: falha transitória na 1ª chamada de findById -> erro controlado e recuperação na retentativa (RN05/RN06) | ✅ Passou | 25 ms |
| Cenário 1.2: falha persistente na 1ª chamada de findById -> erro controlado sem alterar estado | ✅ Passou | 11 ms |
| Cenário 2: falha transitória no updateStatus -> preserva ATIVO e recupera na retentativa (RN05/RN06) | ✅ Passou | 11 ms |
| Cenário 2.1: falha persistente no updateStatus -> aborta operação e mantém horário ocupado | ✅ Passou | 8 ms |
| Cenário 2.2: falha silenciosa no updateStatus (0 linhas afetadas) -> retorna erro controlado e recupera na retentativa | ✅ Passou | 9 ms |
| Cenário 3: falha transitória na 2ª chamada de findById -> rollback e recuperação na retentativa (RN05/RN06) | ✅ Passou | 9 ms |
| Cenário 3.1: falha persistente na 2ª chamada de findById -> rollback em todas as tentativas | ✅ Passou | 9 ms |
