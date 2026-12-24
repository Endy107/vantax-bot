// Plugin giochi-indovina.js per Vantax-Bot
const MIN_NUM = 1;
const MAX_NUM = 100;
const MAX_ATTEMPTS = 10;
const TIMEOUT_MS = 60000; // 60 secondi

const guessGames = global.guessNumberGames || (global.guessNumberGames = new Map());

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'stopindovina' || cmd === 'skipindovina') {
    const active = guessGames.get(m.chat);
    if (!active) {
      return m.reply('Non c\'è nessuna partita di *Indovina il Numero* attiva in questo gruppo.');
    }
    clearTimeout(active.timer);
    guessGames.delete(m.chat);
    return m.reply(`🛑 Partita annullata! Il numero segreto era *${active.secret}*.`);
  }

  if (guessGames.has(m.chat)) {
    const active = guessGames.get(m.chat);
    return m.reply(
      `⚠️ C'è già una partita attiva! Tentativi usati: *${active.attempts}/${MAX_ATTEMPTS}*. Scrivi un numero tra *${MIN_NUM}* e *${MAX_NUM}* oppure usa \`.stopindovina\`.`
    );
  }

  const secret = Math.floor(Math.random() * (MAX_NUM - MIN_NUM + 1)) + MIN_NUM;

  const text =
    `🔢 *INDOVINA IL NUMERO*\n\n` +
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
        body: 'Gioco Indovina il Numero',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = guessGames.get(m.chat);
    if (!current) return;
    guessGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text: `⏰ *TEMPO SCADUTO!*\n\nNessuno ha indovinato. Il numero segreto era *${secret}*.`
    });
  }, TIMEOUT_MS);

  guessGames.set(m.chat, {
    secret,
    attempts: 0,
    startedBy: m.sender,
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = guessGames.get(m.chat);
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
    guessGames.delete(m.chat);

    const winner = m.sender;
    const msg =
      `🎉 *NUMERO INDOVINATO!*\n\n` +
      `• *Vincitore:* @${winner.split('@')[0]}\n` +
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
    guessGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text:
        `💀 *TENTATIVI ESAURITI!*\n\n` +
        `Avete raggiunto il limite di *${MAX_ATTEMPTS}* tentativi.\n` +
        `Il numero segreto era *${active.secret}*.`
    });
    return;
  }

  const hint = guess < active.secret ? '📈 Più *ALTO*' : '📉 Più *BASSO*';
  const remaining = MAX_ATTEMPTS - active.attempts;

  await conn.sendMessage(m.chat, {
    text: `🔢 *${guess}* → ${hint} (tentativi rimasti: *${remaining}*)`
  }, { quoted: m });
};

handler.help = ['indovina', 'stopindovina'];
handler.tags = ['giochi'];
handler.command = /^(indovina|numero|indovinanumero|stopindovina|skipindovina)$/i;
handler.group = true;

export default handler;