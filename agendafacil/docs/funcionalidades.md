# Funcionalidades implementadas

| ID | Requisito | Endpoint | Status |
|---|---|---|---|
| RF01 | Consultar serviços | `GET /services` | Implementado |
| RF02 | Realizar agendamento | `POST /appointments` | Implementado |
| RF03 | Consultar agendamentos | `GET /appointments`, `GET /appointments/{id}` | Implementado |
| RF04 | Cancelar agendamento | `PATCH /appointments/{id}/cancel` | Implementado |
| RF05 | Verificar disponibilidade | `GET /appointments/availability` | Implementado |

## Detalhes dos endpoints

### GET /services
Lista os serviços: `id`, `nome`, `descricao`, `preco`, `duracaoMin`.

### POST /appointments
Corpo:
```json
{ "clienteNome": "Maria", "clienteContato": "maria@email.com", "serviceId": 1, "inicio": "2026-12-20T10:00" }
```
- `inicio` no formato `AAAA-MM-DDTHH:mm` (horário local, sem fuso). O `fim` é calculado pela duração do serviço.
- Respostas: `201` (agendamento criado, status `ATIVO`), `400` (campo ausente/formato inválido), `404` (serviço inexistente), `409` (horário indisponível), `422` (data/horário no passado).

### GET /appointments
Filtros opcionais: `?status=ATIVO|CANCELADO` e `?data=AAAA-MM-DD`. Ordenado por início.

### GET /appointments/{id}
`200` com o agendamento, `404` se não existir, `400` se o id for inválido.

### PATCH /appointments/{id}/cancel
`200` com o agendamento já como `CANCELADO`, `404` se não existir, `409` se já estiver cancelado.

### GET /appointments/availability?date=AAAA-MM-DD&serviceId=1
Retorna os horários livres do dia para o serviço informado:
```json
{ "data": "2026-12-20", "serviceId": 1, "duracaoMin": 30, "horariosDisponiveis": ["09:00", "09:30", "11:00"] }
```
- Funcionamento: 09:00 às 18:00, com início de atendimentos a cada 30 minutos (ver `src/config.js`).
- Só entram horários em que o serviço termina até as 18:00, que não estão no passado e que não conflitam com agendamentos ativos.
- Respostas: `200`, `400` (parâmetros ausentes/inválidos), `404` (serviço inexistente).

## Formato de erro

Todas as respostas de erro têm o formato `{ "erro": "mensagem" }`. Erros inesperados retornam `500` com mensagem genérica, sem stack trace.
