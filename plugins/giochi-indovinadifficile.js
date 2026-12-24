// Plugin giochi-indovinadifficile.js per Vantax-Bot
const MIN_NUM = 1;
const MAX_NUM = 1000;
const MAX_ATTEMPTS = 15;
const TIMEOUT_MS = 120000; 

const guessHardGames = global.guessHardGames || (global.guessHardGames = new Map());

function getTemperatureHint(diff) {
  if (diff <= 10) return '🔥 *Fuoco!* (vicinissimo)';
  if (diff <= 30) return '♨️ *Molto caldo*';
  if (diff <= 80) return '🌤️ *Tiepido*';
  if (diff <= 200) return '❄️ *Freddo*';
  return '🧊 *Glaciale*';
}

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'stopindovinadifficile' || cmd === 'skipindovinadifficile') {
    const active = guessHardGames.get(m.chat);
    if (!active) {
      return m.reply('Non c\'è nessuna partita di *Indovina Difficile* attiva in questo gruppo.');
    }
    clearTimeout(active.timer);
    guessHardGames.delete(m.chat);
    return m.reply(`🛑 Partita annullata! Il numero segreto era *${active.secret}*.`);
  }

  if (guessHardGames.has(m.chat)) {
    const active = guessHardGames.get(m.chat);
    return m.reply(
      `⚠️ C'è già una partita attiva! Tentativi usati: *${active.attempts}/${MAX_ATTEMPTS}*. Scrivi un numero tra *${MIN_NUM}* e *${MAX_NUM}* oppure usa \`.stopindovinadifficile\`.`
    );
  }

  const secret = Math.floor(Math.random() * (MAX_NUM - MIN_NUM + 1)) + MIN_NUM;

  const text =
    `🔢 *INDOVINA IL NUMERO (DIFFICILE)*\n\n` +
    `• *Avviato da:* @${m.sender.split('@')[0]}\n` +
    `• *Intervallo:* *${MIN_NUM} -${MAX_NUM}*\n` +
    `• *Tentativi max:* *${MAX_ATTEMPTS}*\n` +
    `• *Tempo limite:* *${TIMEOUT_MS / 1000}s*\n\n` +
    `_Scrivi un numero in chat per iniziare!_`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Indovina il Numero — Difficile',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = guessHardGames.get(m.chat);
    if (!current) return;
    guessHardGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text: `⏰ *TEMPO SCADUTO!*\n\nNessuno ha indovinato. Il numero segreto era *${secret}*.`
    });
  }, TIMEOUT_MS);

  guessHardGames.set(m.chat, {
    secret,
    attempts: 0,
    startedBy: m.sender,
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = guessHardGames.get(m.chat);
  if (!active) return;

  const rawText = (
    m.text ||
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    ''
  ).trim();

  if (!/^\d+$/.test(rawText)) return;

  const guess = Number(rawText);
  if (guess < MIN_NUM || guess > MAX_NUM) return;

  active.attempts += 1;

  if (guess === active.secret) {
    clearTimeout(active.timer);
    guessHardGames.delete(m.chat);

    const winner = m.sender;
    const msg =
      `🎉 *NUMERO INDOVINATO!*\n\n` +
      `• *Vincitore:* @${winner.split('@')[0]}\n` +
      `• *Difficoltà:* Difficile (${MIN_NUM}-${MAX_NUM})\n` +
      `• *Numero segreto:* *${active.secret}*\n` +
      `• *Tentativi usati:* *${active.attempts}/${MAX_ATT