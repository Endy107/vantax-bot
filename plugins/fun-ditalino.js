// Plugin fun-ditalino.js per Vantax-Bot
const STYLES = [
  'Velocità luce ⚡',
  'Modalità tartaruga 🐢',
  'Precisione chirurgica 🎯',
  'A caso totale 🎲',
  'Da manuale 📘',
  'Disastro comico 😂'
];

const COMMENTS = [
  'Applausi a scena aperta 👏',
  'Meglio riprovare con più calma 👀',
  'Qualcuno chiami il VAR 📺',
  'Tecnica discutibile, impegno massimo 🔥',
  'Risultato imprevedibile 😅'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const score = Math.floor(Math.random() * 11); // 0 - 10
  const style = STYLES[Math.floor(Math.random() * STYLES.length)];
  const comment = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];

  const bar = '█'.repeat(score) + '░'.repeat(10 - score);

  const msg =
    `👉 *FUN DITALINO*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Voto:* *${score}/10* [${bar}]\n` +
    `• *Stile:* ${style}\n\n` +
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

handler.help = ['ditalino [@utente]'];
handler.tags = ['fun'];
handler.command = /^(ditalino|funditalino)$/i;
handler.group = true;

export default handler;