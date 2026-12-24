// Plugin Giochi-toptrivia.js per Vantax-Bot
const memoryTriviaStats = global.triviaLeaderboard || (global.triviaLeaderboard = new Map());

function getTriviaScore(chatId, userId) {
  if (global?.db?.data?.users) {
    const user = global.db.data.users[userId] || (global.db.data.users[userId] = {});
    const val =
      typeof user.trivia === 'number'
        ? user.trivia
        : typeof user.triviapoints === 'number'
          ? user.triviapoints
          : 0;
    return val;
  }

  return memoryTriviaStats.get(`${chatId}:${userId}`) || 0;
}

function collectAllTriviaUsers(participants = [], chatId) {
  const map = new Map();

  for (const p of participants) {
    const jid = p?.jid || p?.id;
    if (jid) map.set(jid, getTriviaScore(chatId, jid));
  }

  if (global?.db?.data?.users) {
    for (const [jid, data] of Object.entries(global.db.data.users)) {
      const score =
        typeof data?.trivia === 'number'
          ? data.trivia
          : typeof data?.triviapoints === 'number'
            ? data.triviapoints
            : 0;
      if (score > 0 && (!map.has(jid) || score > map.get(jid))) {
        map.set(jid, score);
      }
    }
  }

  for (const [key, score] of memoryTriviaStats.entries()) {
    if (!key.startsWith(`${chatId}:`)) continue;
    const jid = key.slice(chatId.length + 1);
    if (score > 0 && (!map.has(jid) || score > map.get(jid))) {
      map.set(jid, score);
    }
  }

  return [...map.entries()]
    .map(([jid, score]) => ({ jid, score }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

const handler = async (m, { conn, participants, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'mytrivia' || cmd === 'puntitrivia') {
    const target = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
    const score = getTriviaScore(m.chat, target);

    const msg =
      `🧠 *PUNTEGGIO TRIVIA*\n\n` +
      `• *Giocatore:* @${target.split('@')[0]}\n` +
      `• *Vittorie / Punti:* *${score}*`;

    return conn.sendMessage(m.chat, {
      text: msg,
      contextInfo: {
        mentionedJid: [target],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Statistiche Trivia',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const ranking = collectAllTriviaUsers(participants, m.chat).slice(0, 10);

  if (!ranking.length) {
    return m.reply('🧠 Nessun punteggio Trivia registrato al momento. Avvia una partita con `.trivia`!');
  }

  const medals = ['🥇', '🥈', '🥉'];
  const lines = ranking.map((entry, idx) => {
    const prefix = medals[idx] || `*${idx + 1}.*`;
    return `${prefix} @${entry.jid.split('@')[0]} — *${entry.score}* pt`;
  });

  const msg =
    `🏆 *CLASSIFICA TRIVIA*\n\n` +
    `${lines.join('\n')}\n\n` +
    `_Usa \`.trivia\` per scalare la classifica!_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: ranking.map(r => r.jid),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Top Trivia',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['toptrivia', 'puntitrivia [@utente]'];
handler.tags = ['giochi'];
handler.command = /^(toptrivia|classificatrivia|puntitrivia|mytrivia)$/i;
handler.group = true;

export default handler;