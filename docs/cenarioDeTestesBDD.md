# Cenários de teste BDD

Cenários automatizados com cucumber-js, em português (Dado/Quando/Então), executados contra a API real com banco SQLite em memória (um banco novo por cenário), sem mocks. As datas dos agendamentos são sempre 7 dias à frente da execução.

## Resumo

| # | Cenário | Classificação | Requisito | Regras de negócio | Arquivo de origem |
|---|---|---|---|---|---|
| 1 | Listar os serviços disponíveis | Sucesso | RF01 | - | `tests/bdd/features/servicos.feature` |
| 2 | Agendar com dados válidos | Sucesso | RF02 | RN07 | `tests/bdd/features/agendamento.feature` |
| 3 | Agendar um serviço inexistente | Falha | RF02 | RN02 | `tests/bdd/features/agendamento.feature` |
| 4 | Agendar em horário que conflita com a duração de outro agendamento | Regra de negócio | RF02 | RN04 | `tests/bdd/features/agendamento.feature` |
| 5 | Cancelar um agendamento ativo libera o horário | Regra de negócio | RF04, RF05 | RN05, RN06 | `tests/bdd/features/cancelamento.feature` |

## Detalhamento

### Cenário 1 - Listar os serviços disponíveis (sucesso, RF01)

- **Dado** que existem serviços cadastrados
- **Quando** o cliente consulta os serviços
- **Então** o sistema deve responder com status 200
- **E** a lista deve conter pelo menos 1 serviço
- **E** cada serviço deve informar nome, preço e duração

### Cenário 2 - Agendar com dados válidos (sucesso, RF02, RN07)

- **Dado** que existem serviços cadastrados
- **Quando** o cliente agenda o serviço "Corte de cabelo" às "10:00" de uma data futura
- **Então** o sistema deve responder com status 201
- **E** o agendamento deve ter status "ATIVO"

### Cenário 3 - Agendar um serviço inexistente (falha, RF02, RN02)

- **Dado** que existem serviços cadastrados
- **Quando** o cliente agenda um serviço inexistente às "10:00" de uma data futura
- **Então** o sistema deve responder com status 404

### Cenário 4 - Agendar em horário que conflita com a duração de outro agendamento (regra de negócio, RF02, RN04)

O serviço "Coloração" dura 90 minutos (10:00 às 11:30), portanto um "Corte de cabelo" às 11:00 sobrepõe o intervalo, mesmo começando depois do início do primeiro.

- **Dado** que existem serviços cadastrados
- **E** que existe um agendamento ativo do serviço "Coloração" às "10:00" de uma data futura
- **Quando** o cliente agenda o serviço "Corte de cabelo" às "11:00" de uma data futura
- **Então** o sistema deve responder com status 409
- **E** a mensagem de erro deve informar que o horário está indisponível

### Cenário 5 - Cancelar um agendamento ativo libera o horário (regra de negócio, RF04, RF05, RN05, RN06)

- **Dado** que existem serviços cadastrados
- **E** que existe um agendamento ativo do serviço "Corte de cabelo" às "10:00" de uma data futura
- **Quando** o cliente consulta a disponibilidade do serviço "Corte de cabelo" nessa data
- **Então** o horário "10:00" não deve estar disponível
- **Quando** o cliente cancela esse agendamento
- **Então** o sistema deve responder com status 200
- **E** o agendamento deve ter status "CANCELADO"
- **Quando** o cliente consulta a disponibilidade do serviço "Corte de cabelo" nessa data
- **Então** o horário "10:00" deve estar disponível

## Execução

```bash
npm run bdd
docker compose --profile test run --rm --name agendafacil-test tests npm run bdd
```

Resultado: 5 cenários e 26 passos, todos aprovados. Evidências em `docs/evidencias/`: `relatorio-bdd.html`, `relatorio-bdd.json` e `bdd-saida.txt` (saída do terminal da execução no container `agendafacil-test`).
