// Plugin Fun-clan.js per Vantax-Bot
const CLANS = [
  { name: 'Vantax Shadow', tag: 'SHD', emoji: '🌑', perk: 'Furtività e colpi critici' },
  { name: 'Solaris Vanguard', tag: 'SLR', emoji: '☀️', perk: 'Rigenerazione e scudi' },
  { name: 'Cyber Syndicate', tag: 'SYN', emoji: '⚡', perk: 'Velocità e hacking' },
  { name: 'Iron Legion', tag: 'IRN', emoji: '🛡️', perk: 'Resistenza massima' },
  { name: 'Crimson Specters', tag: 'CRM', emoji: '🩸', perk: 'Attacco a sorpresa' },
  { name: 'Nova Astral', tag: 'NVA', emoji: '🌌', perk: 'Fortuna e drop rari' }
];

const memoryClans = global.vantaxClans || (global.vantaxClans = new Map());

function findClanByInput(input = '') {
  const clean = input.trim().toLowerCase();
  if (!clean) return null;
  return CLANS.find(
    c =>
      c.name.toLowerCase() === clean ||
      c.tag.toLowerCase() === clean ||
      c.name.toLowerCase().includes(clean)
  ) || null;
}

function getStoredClan(chatId, userId) {
  if (global?.db?.data?.users) {
    const user = global.db.data.users[userId] || (global.db.data.users[userId] = {});
    if (user.clan) {
      return CLANS.find(c => c.name === user.clan) || null;
    }
  }
  const saved = memoryClans.get(`${chatId}:${userId}`);
  return saved ? CLANS.find(c => c.name === saved) || null : null;
}

function setStoredClan(chatId, userId, clanName) {
  if (global?.db?.data?.users) {
    const user = global.db.data.users[userId] || (global.db.data.users[userId] = {});
    user.clan = clanName;
  }
  memoryClans.set(`${chatId}:${userId}`, clanName);
}

const handler = async (m, { conn, args, command }) => {
  const cmd = command.toLowerCase();
  const sub = (args[0] || '').toLowerCase();

  if (sub === 'lista' || sub === 'list' || cmd === 'clans') {
    const listText = CLANS.map(
      (c, i) => `*${i + 1}.* ${c.emoji} *${c.name}* \`[${c.tag}]\` — _${c.perk}_`
    ).join('\n');

    return conn.sendMessage(m.chat, {
      text: `🏯 *CLAN DI VANTAX-BOT*\n\n${listText}\n\n_Usa \`.clan <nome/tag>\` per unirti o \`.clan roll\` per estrarlo._`,
      contextInfo: {
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Lista Clan',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const isTargetOther = target !== m.sender;
  let clan = getStoredClan(m.chat, target);

  const rawArg = args
    .filter(a => !a.startsWith('@'))
    .join(' ')
    .trim();

  if (rawArg.toLowerCase() === 'roll' || rawArg.toLowerCase() === 'random' || !clan) {
    if (isTargetOther && rawArg && rawArg.toLowerCase() !== 'roll' && rawArg.toLowerCase() !== 'random') {
      const picked = findClanByInput(rawArg);
      if (!picked) {
        return m.reply('❌ Clan non trovato. Usa `.clan lista` per vedere i clan disponibili.');
      }
      clan = picked;
      setStoredClan(m.chat, target, clan.name);
    } else if (!isTargetOther && rawArg && rawArg.toLowerCase() !== 'roll' && rawArg.toLowerCase() !== 'random') {
      const picked = findClanByInput(rawArg);
      if (!picked) {
        return m.reply('❌ Clan non trovato. Usa `.clan lista` per vedere i clan disponibili.');
      }
      clan = picked;
      setStoredClan(m.chat, target, clan.name);
    } else if (!clan || rawArg.toLowerCase() === 'roll' || rawArg.toLowerCase() === 'random') {
      if (isTargetOther && clan && rawArg.toLowerCase() !== 'roll') {
        // Mantiene il clan esistente dell'utente menzionato
      } else {
        clan = CLANS[Math.floor(Math.random() * CLANS.length)];
        setStoredClan(m.chat, target, clan.name);
      }
    }
  } else if (!isTargetOther && rawArg) {
    const picked = findClanByInput(rawArg);
    if (!picked) {
      return m.reply('❌ Clan non trovato. Usa `.clan lista` per vedere i clan disponibili.');
    }
    clan = picked;
    setStoredClan(m.chat, target, clan.name);
  }

  const msg =
    `${clan.emoji} *PROFILO CLAN*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Clan:* *${clan.name}* \`[${clan.tag}]\`\n` +
    `• *Bonus:* _${clan.perk}_\n\n` +
    `_Comandi: \`.clan lista\` • \`.clan roll\` • \`.clan <tag>\`_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [target],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Clan ${clan.tag}`,
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['clan [@utente]', 'clan lista', 'clan roll'];
handler.tags = ['fun'];
handler.command = /^(clan|clans|funclan)$/i;
handler.group = true;

export default handler;