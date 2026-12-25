// Plugin fun-pene.js per Vantax-Bot
const COMMENTS = [
  'Formato tascabile, comodo in tasca 🤏',
  'Nella norma del gruppo 👀',
  'Rispettabile, si difende bene 😎',
  'Livello sopra la media 🔥',
  'Quasi da record, chiami il VAR 📺',
  'Fuori scala, serve il porto d\'armi 👑'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const cm = Math.floor(Math.random() * 31); // Da 0 a 30 cm

  let comment = '';
  if (cm <= 3) {
    comment = COMMENTS[0];
  } else if (cm <= 9) {
    comment = COMMENTS[1];
  } else if (cm <= 15) {
    comment = COMMENTS[2];
  } else if (cm <= 21) {
    comment = COMMENTS[3];
  } else if (cm <= 27) {
    comment = COMMENTS[4];
  } else {
    comment = COMMENTS[5];
  }

  const shaftLength = Math.max(1, Math.round((cm / 30) * 12));
  const visual = '8' + '='.repeat(shaftLength) + 'D';

  const msg =
    `📏 *TEST PENE*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Misura:* *${cm} cm*\n` +
    `• *Grafico:* \`${visual}\`\n\n` +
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

handler.help = ['pene [@utente]'];
handler.tags = ['fun'];
handler.command = /^(pene|testpene|funpene)$/i;
handler.group = true;

export default handler;