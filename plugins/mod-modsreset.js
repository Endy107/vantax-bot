// Plugin Mod-modsreset.js per Vantax-Bot
const memoryMutes = global.vantaxMutes || (global.vantaxMutes = new Map());
const memoryWarns = global.vantaxWarns || (global.vantaxWarns = new Map());
const memoryBans = global.vantaxBans || (global.vantaxBans = new Map());
const memoryReports = global.vantaxReports || (global.vantaxReports = new Map());

function ensureChatMaps(chatId) {
  const dbChat = global?.db?.data?.chats
    ? (global.db.data.chats[chatId] || (global.db.data.chats[chatId] = {}))
    : null;

  const mutedUsers = dbChat
    ? (dbChat.mutedUsers && typeof dbChat.mutedUsers === 'object' ? dbChat.mutedUsers : (dbChat.mutedUsers = {}))
    : (memoryMutes.get(chatId) || memoryMutes.set(chatId, {}).get(chatId));

  const warns = dbChat
    ? (dbChat.warns && typeof dbChat.warns === 'object' ? dbChat.warns : (dbChat.warns = {}))
    : (memoryWarns.get(chatId) || memoryWarns.set(chatId, {}).get(chatId));

  const bannedUsers = dbChat
    ? (dbChat.bannedUsers && typeof dbChat.bannedUsers === 'object' ? dbChat.bannedUsers : (dbChat.bannedUsers = {}))
    : (memoryBans.get(chatId) || memoryBans.set(chatId, {}).get(chatId));

  const reports = dbChat
    ? (Array.isArray(dbChat.reports) ? dbChat.reports : (dbChat.reports = []))
    : (memoryReports.get(chatId) || memoryReports.set(chatId, []).get(chatId));

  return { dbChat, mutedUsers, warns, bannedUsers, reports };
}

function normalizeScope(input = '') {
  const clean = input.trim().toLowerCase();
  if (!clean || /^(all|tutto|mod|mods)$/.test(clean)) return 'all';
  if (/^(mute|muta|muti)$/.test(clean)) return 'mute';
  if (/^(warn|warns|avvisi)$/.test(clean)) return 'warn';
  if (/^(ban|bans|bannati)$/.test(clean)) return 'ban';
  if (/^(denunce|denuncia|report|reports|segnalazioni)$/.test(clean)) return 'reports';
  return null;
}

const handler = async (m, { conn, args, isAdmin, isOwner }) => {
  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const rawArg = args.filter(a => !a.startsWith('@')).join(' ').trim();
  const scope = normalizeScope(rawArg);

  if (!scope) {
    return m.reply(
      '⚠️ Categoria non valida.\n' +
      'Usa: `.modreset [all|mute|warn|ban|denunce]` oppure `.modreset @utente`'
    );
  }

  const { dbChat, mutedUsers, warns, bannedUsers, reports } = ensureChatMaps(m.chat);
  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;

  if (target) {
    const cleared = [];

    if ((scope === 'all' || scope === 'mute') && mutedUsers[target]) {
      delete mutedUsers[target];
      cleared.push('mute');
    }
    if ((scope === 'all' || scope === 'warn') && warns[target]) {
      delete warns[target];
      cleared.push('warn');
    }
    if ((scope === 'all' || scope === 'ban') && bannedUsers[target]) {
      delete bannedUsers[target];
      cleared.push('ban');
    }
    if (scope === 'all' || scope === 'reports') {
      const beforeLen = reports.length;
      const filtered = reports.filter(r => r.target !== target);
      if (filtered.length !== beforeLen) {
        reports.length = 0;
        reports.push(...filtered);
        if (dbChat) dbChat.reports = reports;
        memoryReports.set(m.chat, reports);
        cleared.push('denunce');
      }
    }

    if (!cleared.length) {
      return conn.sendMessage(m.chat, {
        text: `ℹ️ Nessun dato di moderazione trovato per @${target.split('@')[0]} (ambito: *${scope}*).`,
        contextInfo: { mentionedJid: [target] }
      }, { quoted: m });
    }

    return conn.sendMessage(m.chat, {
      text:
        `🧹 *RESET MODERAZIONE UTENTE*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Dati rimossi:* *${cleared.join(', ')}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [target, m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Reset moderazione utente',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const summary = [];

  if (scope === 'all' || scope === 'mute') {
    const count = Object.keys(mutedUsers).length;
    for (const k of Object.keys(mutedUsers)) delete mutedUsers[k];
    summary.push(`mute (${count})`);
  }

  if (scope === 'all' || scope === 'warn') {
    const count = Object.keys(warns).length;
    for (const k of Object.keys(warns)) delete warns[k];
    summary.push(`warn (${count})`);
  }

  if (scope === 'all' || scope === 'ban') {
    const count = Object.keys(bannedUsers).length;
    for (const k of Object.keys(bannedUsers)) delete bannedUsers[k];
    summary.push(`ban (${count})`);
  }

  if (scope === 'all' || scope === 'reports') {
    const count = reports.length;
    reports.length = 0;
    if (dbChat) dbChat.reports = [];
    memoryReports.set(m.chat, []);
    summary.push(`denunce (${count})`);
  }

  await conn.sendMessage(m.chat, {
    text:
      `🧹 *RESET MODERAZIONE GRUPPO*\n\n` +
      `• *Ambito:* *${scope}*\n` +
      `• *Azzerati:* ${summary.join(', ')}\n` +
      `• *Da:* @${m.sender.split('@')[0]}`,
    contextInfo: {
      mentionedJid: [m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Reset moderazione completato',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['modreset [all|mute|warn|ban|denunce]', 'modreset @utente'];
handler.tags = ['moderazione'];
handler.command = /^(modreset|modsreset|resetmod|clearmod)$/i;
handler.group = true;
handler.admin = true;

export default handler;