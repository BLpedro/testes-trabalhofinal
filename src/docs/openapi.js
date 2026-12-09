const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` });

const json = (schema, conteudo) => ({ 'application/json': { schema, ...conteudo } });

const resposta = (description, schema, example) => ({
  description,
  content: json(schema, { example }),
});

const erro = (description, mensagem) => resposta(description, ref('Erro'), { erro: mensagem });

const erros = (description, exemplos) => ({
  description,
  content: json(ref('Erro'), {
    examples: Object.fromEntries(
      Object.entries(exemplos).map(([chave, [summary, mensagem]]) => [
        chave,
        { summary, value: { erro: mensagem } },
      ])
    ),
  }),
});

const erroInterno = (description = 'Falha inesperada, por exemplo no acesso ao banco. Os detalhes internos não são expostos.') =>
  erro(description, 'Erro interno. Tente novamente mais tarde.');

const parametroId = {
  name: 'id',
  in: 'path',
  required: true,
  description: 'Identificador do agendamento (inteiro maior que zero).',
  schema: { type: 'integer', minimum: 1 },
  example: 1,
};

const agendamentoAtivo = {
  id: 1,
  clienteNome: 'Maria',
  clienteContato: 'maria@email.com',
  serviceId: 1,
  inicio: '2030-12-20T10:00',
  fim: '2030-12-20T10:30',
  status: 'ATIVO',
};

const agendamentoCancelado = { ...agendamentoAtivo, status: 'CANCELADO' };

const novoAgendamento = {
  clienteNome: 'Maria',
  clienteContato: 'maria@email.com',
  serviceId: 1,
  inicio: '2030-12-20T10:00',
};

const servicos = [
  { id: 1, nome: 'Corte de cabelo', descricao: 'Corte masculino ou feminino', preco: 50, duracaoMin: 30 },
  { id: 2, nome: 'Barba', descricao: 'Aparar e modelar a barba', preco: 30, duracaoMin: 20 },
  { id: 3, nome: 'Coloração', descricao: 'Coloração completa', preco: 120, duracaoMin: 90 },
  { id: 4, nome: 'Manicure', descricao: 'Cuidado completo das unhas das mãos', preco: 40, duracaoMin: 45 },
];

const horariosComUmAgendamento = [
  '09:00', '09:30', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
];

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'AgendaFácil API',
    version: '1.0.0',
    description: [
      'API REST de agendamento de serviços.',
      '',
      'Datas e horários são locais, sem fuso, no formato `AAAA-MM-DDTHH:mm`.',
      '',
      'Todas as respostas de erro têm o formato `{ "erro": "mensagem" }`.',
      '',
      'Comportamentos válidos para qualquer rota:',
      '- Rota inexistente retorna `404` com `{ "erro": "Rota não encontrada." }`.',
      '- Corpo enviado como `application/json` e malformado retorna `400` com `{ "erro": "JSON inválido no corpo da requisição." }`.',
    ].join('\n'),
  },
  servers: [{ url: 'http://localhost:3000' }],
  security: [],
  tags: [
    { name: 'Saúde', description: 'Verificação de funcionamento da API' },
    { name: 'Serviços', description: 'Serviços oferecidos' },
    { name: 'Agendamentos', description: 'Criação, consulta e cancelamento de agendamentos' },
    { name: 'Disponibilidade', description: 'Horários livres para agendamento' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Saúde'],
        summary: 'Verificar a saúde da API',
        description: 'Indica que o servidor está no ar. Não consulta o banco e não está ligado a um RF ou RN.',
        responses: {
          200: resposta(
            'API em funcionamento.',
            {
              type: 'object',
              required: ['status'],
              additionalProperties: false,
              properties: { status: { type: 'string', enum: ['ok'] } },
            },
            { status: 'ok' }
          ),
        },
      },
    },
    '/services': {
      get: {
        tags: ['Serviços'],
        summary: 'Consultar serviços disponíveis',
        description: 'RF01. Lista os serviços cadastrados, ordenados por `id`. Somente eles podem ser agendados (RN02).',
        responses: {
          200: resposta('Lista de serviços.', { type: 'array', items: ref('Service') }, servicos),
          500: erroInterno(),
        },
      },
    },
    '/appointments': {
      post: {
        tags: ['Agendamentos'],
        summary: 'Realizar um agendamento',
        description: [
          'RF02. Cria um agendamento com status `ATIVO`. O `fim` é calculado pela duração do serviço.',
          '',
          '- RN01: nome e contato do cliente são obrigatórios.',
          '- RN02: o serviço precisa existir.',
          '- RN03: o início não pode estar no passado.',
          '- RN04: não pode haver sobreposição com outro agendamento ativo. Horários que apenas se encostam não conflitam.',
          '- RN07: o agendamento só é gravado após todas as validações, na mesma transação da checagem de conflito.',
          '',
          'O horário de funcionamento (09:00 às 18:00) não é validado nesta rota.',
        ].join('\n'),
        requestBody: {
          required: true,
          content: json(ref('AppointmentRequest'), { example: novoAgendamento }),
        },
        responses: {
          201: resposta('Agendamento criado.', ref('Appointment'), agendamentoAtivo),
          400: erros('Campo ausente, formato inválido ou JSON malformado.', {
            clienteAusente: ['Nome ou contato ausente ou vazio (RN01)', 'Nome e contato do cliente são obrigatórios.'],
            serviceIdAusente: ['serviceId ausente ou nulo', 'serviceId é obrigatório.'],
            serviceIdInvalido: ['serviceId não é um inteiro maior que zero', 'serviceId inválido.'],
            inicioInvalido: [
              'inicio ausente ou em formato inválido',
              'inicio deve estar no formato AAAA-MM-DDTHH:mm (ex.: 2026-12-20T10:00).',
            ],
            jsonInvalido: ['Corpo com JSON malformado', 'JSON inválido no corpo da requisição.'],
          }),
          404: erro('Serviço inexistente (RN02).', 'Serviço não encontrado.'),
          409: erro(
            'Horário em conflito com um agendamento ativo (RN04).',
            'Horário indisponível: já existe um agendamento ativo neste intervalo.'
          ),
          422: erro('Início no passado (RN03).', 'Não é possível agendar para uma data/horário no passado.'),
          500: erroInterno(
            'Falha inesperada, por exemplo no acesso ao banco ou corpo acima de 100 KB. Os detalhes internos não são expostos.'
          ),
        },
      },
      get: {
        tags: ['Agendamentos'],
        summary: 'Consultar agendamentos',
        description:
          'RF03. Lista os agendamentos ordenados por início, com filtros opcionais que podem ser combinados. Agendamentos cancelados continuam listados (RN06).',
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            description: 'Filtra pelo status.',
            schema: { type: 'string', enum: ['ATIVO', 'CANCELADO'] },
            example: 'ATIVO',
          },
          {
            name: 'data',
            in: 'query',
            required: false,
            description: 'Filtra pelo dia de início, no formato AAAA-MM-DD.',
            schema: { type: 'string', format: 'date' },
            example: '2030-12-20',
          },
        ],
        responses: {
          200: resposta(
            'Lista de agendamentos. Vazia quando nada corresponde aos filtros.',
            { type: 'array', items: ref('Appointment') },
            [agendamentoAtivo]
          ),
          400: erros('Filtro inválido.', {
            statusInvalido: ['status diferente de ATIVO e CANCELADO', 'status inválido. Use: ATIVO ou CANCELADO.'],
            dataInvalida: ['data em formato inválido ou inexistente', 'data inválida. Use o formato AAAA-MM-DD.'],
          }),
          500: erroInterno(),
        },
      },
    },
    '/appointments/availability': {
      get: {
        tags: ['Disponibilidade'],
        summary: 'Verificar horários disponíveis em um dia',
        description: [
          'RF05. Retorna os horários de início livres para o serviço no dia informado.',
          '',
          'A agenda funciona das 09:00 às 18:00, com inícios a cada 30 minutos, e o serviço precisa terminar até as 18:00.',
          '',
          '- RN02: o serviço precisa existir.',
          '- RN03: horários passados são omitidos (um dia passado retorna lista vazia).',
          '- RN04: horários que conflitam com agendamentos ativos são omitidos.',
          '- RN06: agendamentos cancelados não ocupam horário.',
        ].join('\n'),
        parameters: [
          {
            name: 'date',
            in: 'query',
            required: true,
            description: 'Dia consultado, no formato AAAA-MM-DD.',
            schema: { type: 'string', format: 'date' },
            example: '2030-12-20',
          },
          {
            name: 'serviceId',
            in: 'query',
            required: true,
            description: 'Identificador do serviço (inteiro maior que zero).',
            schema: { type: 'integer', minimum: 1 },
            example: 1,
          },
        ],
        responses: {
          200: resposta(
            'Horários livres. O exemplo considera um agendamento ativo das 10:00 às 10:30.',
            ref('Availability'),
            { data: '2030-12-20', serviceId: 1, duracaoMin: 30, horariosDisponiveis: horariosComUmAgendamento }
          ),
          400: erros('Parâmetro ausente ou inválido.', {
            parametroAusente: ['date ou serviceId ausente', 'Informe date (AAAA-MM-DD) e serviceId.'],
            dateInvalida: ['date em formato inválido ou inexistente', 'date inválida. Use o formato AAAA-MM-DD.'],
            serviceIdInvalido: ['serviceId não é um inteiro maior que zero', 'serviceId inválido.'],
          }),
          404: erro('Serviço inexistente (RN02).', 'Serviço não encontrado.'),
          500: erroInterno(),
        },
      },
    },
    '/appointments/{id}': {
      get: {
        tags: ['Agendamentos'],
        summary: 'Consultar um agendamento',
        description: 'RF03. Retorna o agendamento pelo `id`, ativo ou cancelado (RN06).',
        parameters: [parametroId],
        responses: {
          200: resposta('Agendamento encontrado.', ref('Appointment'), agendamentoAtivo),
          400: erro('id não é um inteiro maior que zero.', 'id inválido.'),
          404: erro('Agendamento inexistente.', 'Agendamento não encontrado.'),
          500: erroInterno(),
        },
      },
    },
    '/appointments/{id}/cancel': {
      patch: {
        tags: ['Agendamentos'],
        summary: 'Cancelar um agendamento',
        description:
          'RF04. Muda o status para `CANCELADO`, sem apagar o registro. Só é possível cancelar um agendamento existente e ainda não cancelado (RN05). O horário volta a ficar livre (RN06). Não recebe corpo.',
        parameters: [parametroId],
        responses: {
          200: resposta('Agendamento cancelado.', ref('Appointment'), agendamentoCancelado),
          400: erro('id não é um inteiro maior que zero.', 'id inválido.'),
          404: erro('Agendamento inexistente (RN05).', 'Agendamento não encontrado.'),
          409: erro('Agendamento já cancelado (RN05).', 'Agendamento já está cancelado.'),
          500: erroInterno(),
        },
      },
    },
  },
  components: {
    schemas: {
      Service: {
        type: 'object',
        required: ['id', 'nome', 'descricao', 'preco', 'duracaoMin'],
        additionalProperties: false,
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', example: 'Corte de cabelo' },
          descricao: { type: 'string', nullable: true, example: 'Corte masculino ou feminino' },
          preco: { type: 'number', example: 50 },
          duracaoMin: { type: 'integer', description: 'Duração em minutos.', example: 30 },
        },
      },
      Appointment: {
        type: 'object',
        required: ['id', 'clienteNome', 'clienteContato', 'serviceId', 'inicio', 'fim', 'status'],
        additionalProperties: false,
        properties: {
          id: { type: 'integer', example: 1 },
          clienteNome: { type: 'string', example: 'Maria' },
          clienteContato: { type: 'string', example: 'maria@email.com' },
          serviceId: { type: 'integer', example: 1 },
          inicio: { type: 'string', description: 'AAAA-MM-DDTHH:mm', example: '2030-12-20T10:00' },
          fim: { type: 'string', description: 'AAAA-MM-DDTHH:mm', example: '2030-12-20T10:30' },
          status: { type: 'string', enum: ['ATIVO', 'CANCELADO'], example: 'ATIVO' },
        },
      },
      AppointmentRequest: {
        type: 'object',
        required: ['clienteNome', 'clienteContato', 'serviceId', 'inicio'],
        properties: {
          clienteNome: {
            type: 'string',
            minLength: 1,
            description: 'Não pode ser vazio. Espaços nas pontas são removidos.',
            example: 'Maria',
          },
          clienteContato: {
            type: 'string',
            minLength: 1,
            description: 'Não pode ser vazio. Espaços nas pontas são removidos.',
            example: 'maria@email.com',
          },
          serviceId: { type: 'integer', minimum: 1, description: 'Id de um serviço cadastrado.', example: 1 },
          inicio: {
            type: 'string',
            pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2})?$',
            description: 'Horário local, AAAA-MM-DDTHH:mm. Segundos são aceitos e descartados.',
            example: '2030-12-20T10:00',
          },
        },
      },
      Availability: {
        type: 'object',
        required: ['data', 'serviceId', 'duracaoMin', 'horariosDisponiveis'],
        additionalProperties: false,
        properties: {
          data: { type: 'string', format: 'date', example: '2030-12-20' },
          serviceId: { type: 'integer', example: 1 },
          duracaoMin: { type: 'integer', example: 30 },
          horariosDisponiveis: {
            type: 'array',
            items: { type: 'string', description: 'HH:mm' },
            example: ['09:00', '09:30', '10:30'],
          },
        },
      },
      Erro: {
        type: 'object',
        required: ['erro'],
        additionalProperties: false,
        properties: { erro: { type: 'string', description: 'Mensagem de erro.' } },
      },
    },
  },
};
