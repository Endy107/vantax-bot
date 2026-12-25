// Plugin fun-lesbica.js per Vantax-Bot
const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const percent = Math.floor(Math.random() * 101); // Da 0% a 100%

  let comment = '';
  if (percent === 0) {
    comment = 'Nessun segnale rilevato 🗿';
  } else if (percent <= 25) {
    comment = 'Percentuale molto bassa 👀';
  } else if (percent <= 50) {
    comment = 'C\'è qualche segnale sospetto 🤔';
  } else if (percent <= 75) {
    comment = 'Eh, abbastanza evidente direi 😂';
  } else if (percent < 100) {
    comment = 'Livello quasi massimo 🏳️‍🌈';
  } else {
    comment = 'Massimo livello raggiunto! 🌈👑';
  }

  const barLength = 10;
  const filled = Math.round((percent / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const msg =
    `👩‍❤️‍👩 *TEST LESBICA*\n\n` +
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

handler.help = ['lesbica [@utente]'];
handler.tags = ['fun'];
handler.command = /^(lesbica|testles