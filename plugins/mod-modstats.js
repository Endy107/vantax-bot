// Plugin Mod-modstats.js per Vantax-Bot
const MAX_WARNS = 3;

const memoryMutes = global.vantaxMutes || (global.vantaxMutes = new Map());
const memoryWarns = global.vantaxWarns || (global.vantaxWarns = new Map());
const memoryBans = global.vantaxBans || (global.vantaxBans = new Map());
const memoryReports = global.vantaxReports || (global.vantaxReports = new Map());

function getChatData(chatId) {
  const dbChat = global?.db?.data?.chats?.[chatId] || {};

  const mutedUsers = dbChat.mutedUsers && typeof dbChat.mutedUsers === 'object'
    ? dbChat.mutedUsers
    : (memoryMutes.get(chatId) || {});

  const warns = dbChat.warns && typeof dbChat.warns === 'object'
    ? dbChat.warns
    : (memoryWarns.get(chatId) || {});

  const bannedUsers = dbChat.bannedUsers && typeof dbChat.bannedUsers === 'object'
    ? dbChat.bannedUsers
    : (memoryBans.get(chatId) || {});

  const reports = Array.isArray(dbChat.reports)
    ? dbChat.reports
    : (memoryReports.get(chatId) || []);

  return { dbChat, mutedUsers, warns, bannedUsers, reports };
}

function isMuteActive(entry) {
  if (!entry) return false;
  if (entry.expiresAt && Date.now() >= entry.expiresAt) return false;
  return true;
}

const handler = async (m, { conn, isAdmin, isOwner }) => {
  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const { dbChat, mutedUsers, warns, bannedUsers, reports } = getChatData(m.chat);
  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;

  if (target) {
    const muteEntry = mutedUsers[target];
    const muted = isMuteActive(muteEntry);
    const warnEntry = warns[target] || { count: 0, reasons: [] };
    const banned = Boolean(bannedUsers[target]);
    const userReports = reports.filter(r => r.target === target).length;

    const msg =
      `📊 *SCHEDA MODERAZIONE UTENTE*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Mutato:* ${muted ? '🔇 Sì' : '🔊 No'}\n` +
      `• *Warn:* *${warnEntry.count || 0}/${MAX_WARNS}*\n` +
      `• *Bannato:* ${banned ? '🚫 Sì' : '✅ No'}\n` +
      `• *Denunce ricevute:* *${userReports}*`;

    return conn.sendMessage(m.chat, {
      text: msg,
      contextInfo: {
        mentionedJid: [target],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Scheda Moderazione',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const activeMutes = Object.entries(mutedUsers).filter(([, data]) => isMuteActive(data)).length;
  const warnedEntries = Object.values(warns).filter(data => (data?.count || 0) > 0);
  const totalWarnPoints = warnedEntries.reduce((sum, data) => sum + (data.count || 0), 0);
  const activeBans = Object.keys(bannedUsers).length;
  const totalReports = reports.length;

  const protections = [
    ['AntiLink', dbChat.antilink],
    ['AntiLinkIG', dbChat.antilinkig],
    ['AntiSpam', dbChat.antispam],
    ['AntiBot', dbChat.antibot],
    ['AntiPorn', dbChat.antiporn],
    ['AntiNuke', dbChat.antinuke]
  ];

  const protLines = protections
    .map(([label, enabled]) => `  • ${label}: ${enabled ? '✅ ON' : '❌ OFF'}`)
    .join('\n');

  const msg =
    `📊 *STATISTICHE MODERAZIONE*\n\n` +
    `• *Utenti mutati:* *${activeMutes}*\n` +
    `• *Utenti con warn:* *${warnedEntries.length}* (*${totalWarnPoints}* warn totali)\n` +
    `• *Utenti bannati:* *${activeBans}*\n` +
    `• *Denunce registrate:* *${totalReports}*\n\n` +
    `🛡️ *Protezioni Gruppo:*\n${protLines}\n\n` +
    `_Usa \`.modstats @utente\` per la scheda di un singolo membro._`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Statistiche Moderazione',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['modstats [@utente]'];
handler.tags = ['moderazione'];
handler.command = /^(modstats|statmod|statistichemod|modinfo)$/i;
handler.group = true;
handler.admin = true;

export default handler;