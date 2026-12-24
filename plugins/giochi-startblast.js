// Plugin giochi-startblast.js per Vantax-Bot
const BLAST_TARGETS = [
  { label: '⚡ Nucleo Alpha', code: 'ALPHA' },
  { label: '🔥 Reattore Omega', code: 'OMEGA' },
  { label: '💥 Scudo Vortex', code: 'VORTEX' },
  { label: '🛰️ Radar Nova', code: 'NOVA' },
  { label: '💣 Pulsante Rosso', code: 'ROSSO' },
  { label: '🎯 Bersaglio Zero', code: 'ZERO' }
];

const ROUND_TIMEOUT_MS = 25000; // 25 secondi
const activeBlasts = global.startBlastGames || (global.startBlastGames = new Map());

function normalize(str = '') {
  return str
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
}

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'stopblast' || cmd === 'annullablast') {
    const current = activeBlasts.get(m.chat);
    if (!current) {
      return m.reply('Non c\'è nessun round di StartBlast attivo in questo gruppo.');
    }
    clearTimeout(current.timer);
    activeBlasts.delete(m.chat);
    return m.reply('🛑 Round di *StartBlast* annullato.');
  }

  if (activeBlasts.has(m.chat)) {
    const current = activeBlasts.get(m.chat);
    return m.reply(
      `⚠️ C'è già un round attivo! Scrivi *${current.code}* per colpire *${current.target.label}* oppure usa \`.stopblast\`.`
    );
  }

  const target = BLAST_TARGETS[Math.floor(Math.random() * BLAST_TARGETS.length)];
  const startedAt = Date.now();

  const text =
    `💥 *STARTBLAST AVVIATO*\n\n` +
    `• *Avviato da:* @${m.sender.split('@')[0]}\n` +
    `• *Bersaglio:* ${target.label}\n` +
    `• *Codice d'attacco:* *${target.code}*\n` +
    `• *Tempo limite:* ${ROUND_TIMEOUT_MS / 1000}s\n\n` +
    `_Scrivi il codice in chat il più velocemente possibile!_`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Gioco StartBlast',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = activeBlasts.get(m.chat);
    if (!current) return;
    activeBlasts.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text:
        `⏰ *BLAST FALLITO!*\n\n` +
        `Tempo scaduto per colpire *${target.label}* (codice: *${target.code}*).`
    });
  }, ROUND_TIMEOUT_MS);

  activeBlasts.set(m.chat, {
    target,
    code: target.code,
    startedBy: m.sender,
    startedAt,
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = activeBlasts.get(m.chat);
  if (!active) return;

  const rawText =
    m.text ||
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    '';

  if (!rawText) return;

  const cleaned = normalize(rawText);
  if (!cleaned || cleaned !== active.code) return;

  clearTimeout(active.timer);
  activeBlasts.delete(m.chat);

  const reactionMs = Date.now() - active.startedAt;
  const seconds = (reactionMs / 1000).toFixed(2);
  const winner = m.sender;

  const msg =
    `💥 *BERSAGLIO COLPITO!*\n\n` +
    `• *Vincitore:* @${winner.split('@')[0]}\n` +
    `• *Bersaglio:* ${active.target.label}\n` +
    `• *Codice:* *${active.code}*\n` +
    `• *Tempo di reazione:* *${seconds}s*`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [winner],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Colpito in ${seconds}s!`,
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['startblast', 'stopblast'];
handler.tags = ['giochi'];
handler.command = /^(startblast|blast|stopblast|annullablast)$/i;
handler.group = true;

export default handler;