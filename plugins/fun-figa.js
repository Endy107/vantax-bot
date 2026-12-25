// Plugin fun-figa.js per Vantax-Bot
const COMMENTS = [
  'Percentuale minima, si riprova 👀',
  'Un po\' timida ma c\'è 🤔',
  'Livello nella media del gruppo 😎',
  'Qui si inizia a ragionare 🔥',
  'Quasi al top, applausi 👏',
  'Livello massimo raggiunto! 👑'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const percent = Math.floor(Math.random() * 101); // Da 0% a 100%

  let comment = '';
  if (percent === 0) {
    comment = COMMENTS[0];
  } else if (percent <= 25) {
    comment = COMMENTS[1];
  } else if (percent <= 50) {
    comment = COMMENTS[2];
  } else if (percent <= 75) {
    comment = COMMENTS[3];
  } else if (percent < 100) {
    comment = COMMENTS[4];
  } else {
    comment = COMMENTS[5];
  }

  const barLength = 10;
  const filled = Math.round((percent / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const msg =
    `✨ *TEST FIGA*\n\n` +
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

handler.help = ['figa [@utente]'];
handler.tags = ['fun'];
handler.command = /^(figa|testfiga|funfiga)$/i;
handler.group = true;

export default handler;