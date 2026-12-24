// Plugin bestemmiometro.js per Vantax-Bot
const BAD_WORDS_REGEX = /\b(dio\s*(porco|cane|boia|faino|ladro|bestia|merda|assassino|impiccato|maiale|infame|bastardo|schifoso|negro|ebreo|zingaro)|madonna\s*(puttana|troia|maiala|cane|porca|assassina|schifosa|ladra|impiccata)|cristo\s*(porco|cane|ladro|bastardo|schifoso)|gesu\s*(porco|cane|ladro)|porco\s*dio|dio\s*delle\s*bestie)\b/i;

const memoryStats = global.bestemmiometroMemory || (global.bestemmiometroMemory = new Map());

function normalizeText(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getUserRecord(chatId, userId) {
  if (global?.db?.data?.users) {
    const user = global.db.data.users[userId] || (global.db.data.users[userId] = {});
    if (typeof user.bestemmie !== 'number') user.bestemmie = 0;
    return {
      get: () => user.bestemmie,
      add: (n = 1) => {
        user.bestemmie += n;
        return user.bestemmie;
      }
    };
  }

  const key = `${chatId}:${userId}`;
  if (!memoryStats.has(key)) memoryStats.set(key, 0);
  return {
    get: () => memoryStats.get(key) || 0,
    add: (n = 1) => {
      const next = (memoryStats.get(key) || 0) + n;
      memoryStats.set(key, next);
      return next;
    }
  };
}

function getRank(count) {
  if (count === 0) return '😇 Chierichetto';
  if (count < 5) return '🙂 Principiante';
  if (count < 15) return '🔥 Apprendista';
  if (count < 35) return '⚡ Veterano';
  if (count < 70) return '👹 Maestro';
  return '👑 Divinità dell\'Inferno';
}

const handler = async (m, { conn, participants, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'topbestemmie' || cmd === 'classificabestemmie') {
    const groupJids = (participants || []).map(p => p.jid || p.id).filter(Boolean);

    const ranking = groupJids
      .map(jid => ({
        jid,
        count: getUserRecord(m.chat, jid).get()
      }))
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    if (!ranking.length) {
      return m.reply('😇 Nessuna bestemmia registrata in questo gruppo.');
    }

    const medals = ['🥇', '🥈', '🥉'];
    const lines = ranking.map((entry, i) => {
      const prefix = medals[i] || `*${i + 1}.*`;
      return `${prefix} @${entry.jid.split('@')[0]} — *${entry.count}*`;
    });

    const msg =
      `⛪ *CLASSIFICA BESTEMMIOMETRO*\n\n` +
      `${lines.join('\n')}`;

    return conn.sendMessage(m.chat, {
      text: msg,
      contextInfo: {
        mentionedJid: ranking.map(r => r.jid),
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Top Bestemmie',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const count = getUserRecord(m.chat, target).get();
  const rank = getRank(count);

  const msg =
    `⛪ *BESTEMMIOMETRO*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Totale:* *${count}*\n` +
    `• *Livello:* ${rank}`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [target],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Bestemmiometro attivo',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.before = async function (m) {
  if (!m.isGroup || m.key?.fromMe) return;

  const rawText =
    m.text ||
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    '';

  if (!rawText) return;

  const normalized = normalizeText(rawText);
  if (!BAD_WORDS_REGEX.test(normalized)) return;

  const sender = m.key?.participant || m.participant || m.sender;
  if (!sender) return;

  getUserRecord(m.chat, sender).add(1);
};

handler.help = ['bestemmiometro [@utente]', 'topbestemmie'];
handler.tags = ['fun'];
handler.command = /^(bestemmiometro|bestemmie|topbestemmie|classificabestemmie)$/i;
handler.group = true;

export default handler;