// Plugin fun-sega.js per Vantax-Bot
const COMMENTS = [
  'Niente male, ritmo costante! 👏',
  'Livello olimpionico 🔥',
  'Tutto nella norma 👀',
  'Velocità da principiante, riprova 😂',
  'Serve il VAR per confermare il tempo 📺',
  'Prestazione leggendaria 📜'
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
    `✊ *FUN SEGA*\n\n` +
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

handler.help = ['sega [@utente]'];
handler.tags = ['fun'];
handler.command = /^(sega|funsega)$/i;
handler.group = true;

export default handler;