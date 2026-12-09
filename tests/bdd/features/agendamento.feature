# language: pt
Funcionalidade: Realizar agendamento (RF02)
  Para reservar um horário
  Como cliente
  Eu quero agendar um serviço respeitando as regras de negócio

  Cenário: Agendar com dados válidos
    Dado que existem serviços cadastrados
    Quando o cliente agenda o serviço "Corte de cabelo" às "10:00" de uma data futura
    Então o sistema deve responder com status 201
    E o agendamento deve ter status "ATIVO"

  Cenário: Agendar um serviço inexistente
    Dado que existem serviços cadastrados
    Quando o cliente agenda um serviço inexistente às "10:00" de uma data futura
    Então o sistema deve responder com status 404

  Cenário: Agendar em horário que conflita com a duração de outro agendamento
    Dado que existem serviços cadastrados
    E que existe um agendamento ativo do serviço "Coloração" às "10:00" de uma data futura
    Quando o cliente agenda o serviço "Corte de cabelo" às "11:00" de uma data futura
    Então o sistema deve responder com status 409
    E a mensagem de erro deve informar que o horário está indisponível
