// Plugin fun-famiglia.js per Vantax-Bot
const ROLES = [
  { label: '👑 Capofamiglia', key: 'head' },
  { label: '🤱 Mamma', key: 'mom' },
  { label: '🧔 Papà', key: 'dad' },
  { label: '😈 Pecora nera', key: 'blackSheep' },
  { label: '🧠 Genio di casa', key: 'genius' },
  { label: '😴 Quello che dorme sempre', key: 'sleeper' },
  { label: '🐶 Cane di famiglia', key: 'dog' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const handler = async (m, { conn, participants }) => {
  const botJid = conn.user?.id ? conn.user.id.split(':')[0] + '@s.whatsapp.net' : null;

  const groupMembers = (participants || [])
    .map(p => p.jid || p.id)
    .filter(jid => jid && jid !== botJid);

  if (groupMembers.length < 2) {
    return m.reply('Servono almeno 2 membri nel gruppo per creare la famiglia.');
  }

  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;
  const pool = shuffle(groupMembers);

  const lines = [];
  const mentions = new Set();

  if (target) {
    const partner = pool.find(jid => jid !== target) || m.sender;
    const pet = pool.find(jid => jid !== target && jid !== partner) || target;

    mentions.add(m.sender);
    mentions.add(target);
    mentions.add(partner);
    mentions.add(pet);

    lines.push(`• *Richiedente:* @${m.sender.split('@')[0]}`);
    lines.push(`• *Partner:* @${target.split('@')[0]}`);
    lines.push(`• *Padrino/Madrina:* @${partner.split('@')[0]}`);
    lines.push(`• *Animale di casa:* @${pet.split('@')[0]}`);
  } else {
    const assigned = ROLES.slice(0, Math.min(ROLES.length, pool.length));
    assigned.forEach((role, idx) => {
      const member = pool[idx];
      mentions.add(member);
      lines.push(`• *${role.label}:* @${member.split('@')[0]}`);
    });
  }

  const msg =
    `👨‍👩‍👧‍👦 *FAMIGLIA DEL GRUPPO*\n\n` +
    `${lines.join('\n')}\n\n` +
    `_Generata casualmente da Vantax-Bot_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [...mentions],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Fun Famiglia',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['famiglia [@utente]'];
handler.tags = ['fun'];
handler.command = /^(famiglia|family|f famiglia)$/i;
handler.group = true;

export default handler;