// Plugin giochi-indovinamedio.js per Vantax-Bot
const MIN_NUM = 1;
const MAX_NUM = 500;
const MAX_ATTEMPTS = 12;
const TIMEOUT_MS = 90000; // 90 secondi

const guessMediumGames = global.guessMediumGames || (global.guessMediumGames = new Map());

function getTemperatureHint(diff) {
  if (diff <= 5) return '🔥 *Fuoco!* (vicinissimo)';
  if (diff <= 15) return '♨️ *Molto caldo*';
  if (diff <= 40) return '🌤️ *Tiepido*';
  if (diff <= 100) return '❄️ *Freddo*';
  return '🧊 *Glaciale*';
}

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'stopindovinamedio' || cmd === 'skipindovinamedio') {
    const active = guessMediumGames.get(m.chat);
    if (!active) {
      return m.reply('Non c\'è nessuna partita di *Indovina Medio* attiva in questo gruppo.');
    }
    clearTimeout(active.timer);
    guessMediumGames.delete(m.chat);
    return m.reply(`🛑 Partita annullata! Il numero segreto era *${active.secret}*.`);
  }

  if (guessMediumGames.has(m.chat)) {
    const active = guessMediumGames.get(m.chat);
    return m.reply(
      `⚠️ C'è già una partita attiva! Tentativi usati: *${active.attempts}/${MAX_ATTEMPTS}*. Scrivi un numero tra *${MIN_NUM}* e *${MAX_NUM}* oppure usa \`.stopindovinamedio\`.`
    );
  }

  const secret = Math.floor(Math.random() * (MAX_NUM - MIN_NUM + 1)) + MIN_NUM;

  const text =
    `🔢 *INDOVINA IL NUMERO (MEDIO)*\n\n` +
    `• *Avviato da:* @${m.sender.split('@')[0]}\n` +
    `• *Intervallo:* *${MIN_NUM} - ${MAX_NUM}*\n` +
    `• *Tentativi max:* *${MAX_ATTEMPTS}*\n` +
    `• *Tempo limite:* *${TIMEOUT_MS / 1000}s*\n\n` +
    `_Scrivi un numero in chat per iniziare!_`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Indovina il Numero — Medio',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = guessMediumGames.get(m.chat);
    if (!current) return;
    guessMediumGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text: `⏰ *TEMPO SCADUTO!*\n\nNessuno ha indovinato. Il numero segreto era *${secret}*.`
    });
  }, TIMEOUT_MS);

  guessMediumGames.set(m.chat, {
    secret,
    attempts: 0,
    startedBy: m.sender,
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = guessMediumGames.get(m.chat);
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
    guessMediumGames.delete(m.chat);

    const winner = m.sender;
    const msg =
      `🎉 *NUMERO INDOVINATO!*\n\n` +
      `• *Vincitore:* @${winner.split('@')[0]}\n` +
      `• *Difficoltà:* Medio (${MIN_NUM}-${MAX_NUM})\n` +
      `• *Numero segreto:* *${active.secret}*\n` +
      `• *Tentativi usati:* *${active.attempts}/${MAX_ATTEMPTS}*`;

    await conn.sendMessage(m.chat, {
      text: msg,
      contextInfo: {
        mentionedJid: [winner],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Hai vinto!',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
    return;
  }

  if (active.attempts >= MAX_ATTEMPTS) {
    clearTimeout(active.timer);
    guessMediumGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text:
        `💀 *TENTATIVI ESAURITI!*\n\n` +
        `Avete raggiunto il limite di *${MAX_ATTEMPTS}* tentativi.\n` +
        `Il numero segreto era *${active.secret}*.`
    });
    return;
  }

  const diff = Math.abs(active.secret - guess);
  const direction = guess < active.secret ? '📈 Più *ALTO*' : '📉 Più *BASSO*';
  const temp = getTemperatureHint(diff);
  const remaining = MAX_ATTEMPTS - active.attempts;

  await conn.sendMessage(m.chat, {
    text: `🔢 *${guess}* → ${direction} | ${temp}\n• Tentativi rimasti: *${remaining}*`
  }, { quoted: m });
};

handler.help = ['indovinamedio', 'stopindovinamedio'];
handler.tags = ['giochi'];
handler.command = /^(indovinamedio|numeromedio|stopindovinamedio|skipindovinamedio)$/i;
handler.group = true;

export default handler;