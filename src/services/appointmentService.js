// Regras de negócio dos agendamentos (RN01 a RN07).
// Os repositórios são usados via objeto do módulo para permitir jest.spyOn nos testes.

const { AppError } = require('../errors');
const config = require('../config');
const { parseData, parseDataHora, formatar, agora } = require('../utils/datetime');
const appointmentRepository = require('../repositories/appointmentRepository');
const serviceRepository = require('../repositories/serviceRepository');

const STATUS_VALIDOS = ['ATIVO', 'CANCELADO'];
const FORMATO_DATAHORA = 'inicio deve estar no formato AAAA-MM-DDTHH:mm (ex.: 2026-12-20T10:00).';

const textoPreenchido = (v) => typeof v === 'string' && v.trim().length > 0;

function parseId(valor, nome) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(400, `${nome} inválido.`);
  return n;
}

function buscarServico(db, serviceId) {
  const servico = serviceRepository.findById(db, serviceId);
  if (!servico) throw new AppError(404, 'Serviço não encontrado.'); // RN02
  return servico;
}

// RF02 - Realizar agendamento
function create(db, body) {
  const { clienteNome, clienteContato, serviceId, inicio } = body || {};

  // RN01
  if (!textoPreenchido(clienteNome) || !textoPreenchido(clienteContato)) {
    throw new AppError(400, 'Nome e contato do cliente são obrigatórios.');
  }
  if (serviceId === undefined || serviceId === null) {
    throw new AppError(400, 'serviceId é obrigatório.');
  }
  const idServico = parseId(serviceId, 'serviceId');

  const inicioMin = parseDataHora(inicio);
  if (inicioMin === null) throw new AppError(400, FORMATO_DATAHORA);

  // RN02
  const servico = buscarServico(db, idServico);

  // RN03
  if (inicioMin < agora()) {
    throw new AppError(422, 'Não é possível agendar para uma data/horário no passado.');
  }

  const inicioStr = formatar(inicioMin);
  const fimStr = formatar(inicioMin + servico.duracaoMin);

  // RN04 + RN07: a verificação de conflito e a gravação acontecem na mesma transação.
  // Se qualquer etapa falhar, nada é gravado e o horário continua livre.
  const confirmar = db.transaction(() => {
    const conflitos = appointmentRepository.findActiveOverlapping(db, inicioStr, fimStr);
    if (conflitos.length > 0) {
      throw new AppError(409, 'Horário indisponível: já existe um agendamento ativo neste intervalo.');
    }
    const id = appointmentRepository.insert(db, {
      clienteNome: clienteNome.trim(),
      clienteContato: clienteContato.trim(),
      serviceId: idServico,
      inicio: inicioStr,
      fim: fimStr,
    });
    return appointmentRepository.findById(db, id);
  });

  return confirmar();
}

// RF03 - Consultar agendamentos
function list(db, query = {}) {
  const { status, data } = query;
  if (status !== undefined && !STATUS_VALIDOS.includes(status)) {
    throw new AppError(400, `status inválido. Use: ${STATUS_VALIDOS.join(' ou ')}.`);
  }
  if (data !== undefined && parseData(data) === null) {
    throw new AppError(400, 'data inválida. Use o formato AAAA-MM-DD.');
  }
  return appointmentRepository.list(db, { status, data });
}

// RF03 - Consultar um agendamento
function getById(db, idParam) {
  const id = parseId(idParam, 'id');
  const agendamento = appointmentRepository.findById(db, id);
  if (!agendamento) throw new AppError(404, 'Agendamento não encontrado.');
  return agendamento;
}

// RF04 - Cancelar agendamento
function cancel(db, idParam) {
  const id = parseId(idParam, 'id');

  // RN05 + RN06: validação, atualização e leitura final ocorrem na mesma transação.
  // Se a persistência falhar ou não atualizar o registro, nada é persistido.
  const confirmar = db.transaction(() => {
    const agendamento = getById(db, id); // 404 se não existe (RN05)
    if (agendamento.status === 'CANCELADO') {
      throw new AppError(409, 'Agendamento já está cancelado.'); // RN05
    }
    // RN06: ao mudar o status para CANCELADO, o horário deixa de entrar na verificação
    // de conflitos (que considera apenas agendamentos ATIVOS) e fica livre.
    const atualizados = appointmentRepository.updateStatus(db, agendamento.id, 'CANCELADO');
    if (!atualizados) {
      throw new Error('Falha ao atualizar status do agendamento.');
    }
    return appointmentRepository.findById(db, agendamento.id);
  });

  return confirmar();
}

// RF05 - Verificar disponibilidade de horários em um dia
function availability(db, query = {}) {
  const { date, serviceId } = query;
  if (!date || serviceId === undefined) {
    throw new AppError(400, 'Informe date (AAAA-MM-DD) e serviceId.');
  }
  const diaMin = parseData(date);
  if (diaMin === null) throw new AppError(400, 'date inválida. Use o formato AAAA-MM-DD.');
  const idServico = parseId(serviceId, 'serviceId');
  const servico = buscarServico(db, idServico);

  const abertura = diaMin + config.ABERTURA_MIN;
  const fechamento = diaMin + config.FECHAMENTO_MIN;

  const ocupados = appointmentRepository
    .findActiveOverlapping(db, formatar(abertura), formatar(fechamento))
    .map((a) => ({ ini: parseDataHora(a.inicio), fim: parseDataHora(a.fim) }));

  const hoje = agora();
  const horarios = [];
  for (let t = abertura; t + servico.duracaoMin <= fechamento; t += config.PASSO_MIN) {
    if (t < hoje) continue; // RN03: horários passados não ficam disponíveis
    const fimT = t + servico.duracaoMin;
    const conflita = ocupados.some((o) => o.ini < fimT && o.fim > t); // RN04
    if (!conflita) horarios.push(formatar(t).slice(11));
  }

  return {
    data: date,
    serviceId: idServico,
    duracaoMin: servico.duracaoMin,
    horariosDisponiveis: horarios,
  };
}

module.exports = { create, list, getById, cancel, availability };
