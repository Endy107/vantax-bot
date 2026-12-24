// Plugin fun-sborra.js per Vantax-Bot
const COMMENTS = [
  'Risultato nella norma 👀',
  'Livello decisamente alto 🔥',
  'Ci si poteva impegnare di più 😂',
  'Serve il VAR per confermare 📺',
  'Prestazione da record 📜',
  'Tutto tranquillo per oggi 😅'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const percent = Math.floor(Math.random() * 101); // Da 0% a 100%
  const comment = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];

  const barLength = 10;
  const filled = Math.round((percent / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const msg =
    `💦 *FUN SBORRA*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Percentuale:* *${percent}%*\n` +
    `• *Livello:* [${bar}]\n\n` +
    `_${comment}_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [target],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Fun command',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['sborra [@utente]'];
handler.tags = ['fun'];
handler.command = /^(sborra|funsborra)$/i;
handler.group = true;

export default handler;