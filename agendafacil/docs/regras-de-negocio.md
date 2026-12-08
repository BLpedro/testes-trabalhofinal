# Regras de negócio

| ID | Regra | Adotada? | Como foi implementada |
|---|---|---|---|
| RN01 | Todo agendamento deve ter nome e contato do cliente | Sim | Campos vazios ou ausentes retornam `400`. |
| RN02 | Somente serviços cadastrados podem ser agendados | Sim | `serviceId` inexistente retorna `404`. |
| RN03 | Não permitir agendamento em data passada | Sim | `inicio` anterior ao momento atual retorna `422`. A disponibilidade também omite horários passados. |
| RN04 | Sem dois agendamentos ativos no mesmo horário, considerando a duração | Sim | Há conflito quando `novoInicio < fimExistente` e `novoFim > inicioExistente`, só entre agendamentos `ATIVO`. Horários que apenas se encostam (um termina quando o outro começa) **não** conflitam. Retorna `409`. |
| RN05 | Só cancela agendamento existente e não cancelado | Sim | Inexistente: `404`. Já cancelado: `409`. |
| RN06 | Cancelar libera o horário | Sim | O cancelamento muda o status para `CANCELADO`, e a verificação de conflito considera apenas `ATIVO`. O registro é mantido (não é apagado). |
| RN07 | Agendamento só é confirmado após as validações | Sim | Todas as validações vêm antes da gravação. A checagem de conflito e a gravação ocorrem na **mesma transação**: se a gravação falhar, nada é salvo e o horário continua livre. |

## Decisões e adaptações da equipe

- **Fuso horário:** datas e horários são tratados como horário local da empresa, sem fuso, no formato `AAAA-MM-DDTHH:mm`.
- **Horário de funcionamento:** 09:00 às 18:00, com início de atendimentos a cada 30 minutos. Vale para a consulta de disponibilidade (RF05).
- **Agendamento fora do horário de funcionamento:** o `POST /appointments` não rejeita esse caso, porque não está nas regras RN01 a RN07. Se a equipe quiser rejeitar, é uma regra nova (RN08).
- **Cancelamento:** o agendamento não é apagado, apenas muda de status, mantendo o histórico.
