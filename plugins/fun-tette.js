// Plugin fun-tette.js per Vantax-Bot
const SIZES = ['AA', 'A', 'B', 'C', 'D', 'DD', 'E', 'F'];

const COMMENTS = [
  'Taglia minimal, stile elegante 👀',
  'Nella media del gruppo 😎',
  'Livello decisamente notevole 🔥',
  'Qui si alza l\'asticella 👏',
  'Risultato da copertina, serve il VAR 📺',
  'Fuori scala totale 👑'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const percent = Math.floor(Math.random() * 101); // Da 0% a 100%
  const sizeIndex = Math.min(
    SIZES.length - 1,
    Math.floor((percent / 101) * SIZES.length)
  );
  const size = SIZES[sizeIndex];

  let comment = '';
  if (percent < 15) {
    comment = COMMENTS[0];
  } else if (percent < 35) {
    comment = COMMENTS[1];
  } else if (percent < 55) {
    comment = COMMENTS[2];
  } else if (percent < 75) {
    comment = COMMENTS[3];
  } else if (percent < 95) {
    comment = COMMENTS[4];
  } else {
    comment = COMMENTS[5];
  }

  const barLength = 10;
  const filled = Math.round((percent / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const msg =
    `🍒 *TEST TETTE*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Taglia:* *${size}*\n` +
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

handler.help = ['tette [@utente]'];
handler.tags = ['fun'];
handler.command = /^(tette|testtette|funtette)$/i;
handler.group = true;

export default handler;