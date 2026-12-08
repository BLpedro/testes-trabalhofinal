// Datas "locais" (sem fuso) representadas como minutos desde 1970-01-01.
// No banco e na API o formato é texto: "AAAA-MM-DDTHH:mm" (ordenável como string).

const RE_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;
const RE_DATAHORA = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/;

const pad = (n) => String(n).padStart(2, '0');

// "2026-12-20" -> minutos (meia-noite) ou null se inválida (ex.: 2026-02-30)
function parseData(str) {
  if (typeof str !== 'string') return null;
  const m = RE_DATA.exec(str);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return ms / 60000;
}

// "2026-12-20T10:30" (segundos opcionais) -> minutos ou null se inválida
function parseDataHora(str) {
  if (typeof str !== 'string') return null;
  const m = RE_DATAHORA.exec(str);
  if (!m) return null;
  const dia = parseData(m[1]);
  const [h, min] = [Number(m[2]), Number(m[3])];
  if (dia === null || h > 23 || min > 59) return null;
  return dia + h * 60 + min;
}

// minutos -> "AAAA-MM-DDTHH:mm"
function formatar(minutos) {
  const d = new Date(minutos * 60000);
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  );
}

// Hora atual do servidor, no mesmo formato de minutos "locais".
function agora() {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()) / 60000;
}

module.exports = { parseData, parseDataHora, formatar, agora };
