// Plugin Fun-abbraccia.js per Vantax-Bot
const HUG_STYLES = [
  'Abbraccio stritolante 🐻',
  'Abbraccio caloroso ☀️',
  'Abbraccio al volo ⚡',
  'Abbraccio consolatorio 🤍',
  'Abbraccio da film 🎬',
  'Abbraccio infinito ♾️'
];

const COMMENTS = [
  'Serve sempre al momento giusto 👏',
  'Livello di affetto decisamente alto ✨',
  'Attenzione alle costole 😅',
  'Pace fatta all\'istante 🕊️',
  'Momento wholesome del gruppo 🥹'
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    null;

  const sender = m.sender;
  const intensity = Math.floor(Math.random() * 51) + 50; // 50% - 100%
  const style = HUG_STYLES[Math.floor(Math.random() * HUG_STYLES.length)];
  const comment = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];

  const barLength = 10;
  const filled = Math.round((intensity / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const isSelfOrNoTarget = !target || target === sender;
  const mentions = isSelfOrNoTarget ? [sender] : [sender, target];

  const msg = isSelfOrNoTarget
    ? `🤗 *ABBRACCIO*\n\n` +
      `• *Da:* @${sender.split('@')[0]}\n` +
      `• *A:* se stesso (il bot ti manda un abbraccio extra!)\n` +
      `• *Tipo:* ${style}\n` +
      `• *Intensità:* *${intensity}%* [${bar}]\n\n` +
      `_${comment}_`
    : `🤗 *ABBRACCIO*\n\n` +
      `• *Da:* @${sender.split('@')[0]}\n` +
      `• *A:* @${target.split('@')[0]}\n` +
      `• *Tipo:* ${style}\n` +
      `• *Intensità:* *${intensity}%* [${bar}]\n\n` +
      `_${comment}_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: mentions,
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

handler.help = ['abbraccia [@utente]'];
handler.tags = ['fun'];
handler.command = /^(abbraccia|hug|funabbraccia)$/i;
handler.group = true;

export default handler;