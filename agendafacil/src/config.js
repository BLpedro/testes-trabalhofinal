// Horário de funcionamento usado na consulta de disponibilidade (RF05).
// Decisão da equipe: horários são "locais" (sem fuso) e a agenda abre das 09:00 às 18:00,
// com início de atendimentos a cada 30 minutos.
module.exports = {
  ABERTURA_MIN: 9 * 60,
  FECHAMENTO_MIN: 18 * 60,
  PASSO_MIN: 30,
};
