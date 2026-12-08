# language: pt
Funcionalidade: Consultar serviços (RF01)
  Para escolher o que agendar
  Como cliente
  Eu quero ver os serviços disponíveis com preço e duração

  Cenário: Listar os serviços disponíveis
    Dado que existem serviços cadastrados
    Quando o cliente consulta os serviços
    Então o sistema deve responder com status 200
    E a lista deve conter pelo menos 1 serviço
    E cada serviço deve informar nome, preço e duração
