# language: pt
Funcionalidade: Cancelar agendamento (RF04)
  Para liberar um horário que não será usado
  Como cliente
  Eu quero cancelar um agendamento ativo

  Cenário: Cancelar um agendamento ativo libera o horário
    Dado que existem serviços cadastrados
    E que existe um agendamento ativo do serviço "Corte de cabelo" às "10:00" de uma data futura
    Quando o cliente consulta a disponibilidade do serviço "Corte de cabelo" nessa data
    Então o horário "10:00" não deve estar disponível
    Quando o cliente cancela esse agendamento
    Então o sistema deve responder com status 200
    E o agendamento deve ter status "CANCELADO"
    Quando o cliente consulta a disponibilidade do serviço "Corte de cabelo" nessa data
    Então o horário "10:00" deve estar disponível
