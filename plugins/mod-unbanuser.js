// Plugin Mod-unbanuser.js per Vantax-Bot
const memoryBans = global.vantaxBans || (global.vantaxBans = new Map());

function getChatBanMap(chatId) {
  if (global?.db?.data?.chats) {
    const chat = global.db.data.chats[chatId] || (global.db.data.chats[chatId] = {});
    if (!chat.bannedUsers || typeof chat.bannedUsers !== 'object') {
      chat.bannedUsers = {};
    }
    return chat.bannedUsers;
  }

  if (!memoryBans.has(chatId)) {
    memoryBans.set(chatId, {});
  }
  return memoryBans.get(chatId);
}

const handler = async (m, { conn, args, command, isAdmin, isOwner }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const banned = getChatBanMap(m.chat);

  if (cmd === 'unbanall' || cmd === 'sbantutti' || cmd === 'clearbans') {
    const keys = Object.keys(banned);
    if (!keys.length) {
      return m.reply('ℹ️ Non ci sono utenti bannati da sbloccare in questo gruppo.');
    }

    for (const jid of keys) {
      delete banned[jid];
    }

    return conn.sendMessage(m.chat, {
      text:
        `✅ *LISTA BAN SVUOTATA*\n\n` +
        `• *Utenti sbannati:* *${keys.length}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Unban di massa completato',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  let target = m.mentionedJid?.[0] || m.quoted?.sender || null;

  // Supporto opzionale tramite numero (es. .unban 393401234567)
  if (!target && args[0]) {
    const cleanNum = args[0].replace(/[^0-9]/g, '');
    if (cleanNum.length >= 8) {
      target = `${cleanNum}@s.whatsapp.net`;
    }
  }

  if (!target) {
    return m.reply('⚠️ Menziona un utente, rispondi a un suo messaggio o inserisci il numero.\nEsempio: `.unban @utente` oppure `.unban 393401234567`');
  }

  if (!banned[target]) {
    return conn.sendMessage(m.chat, {
      text: `ℹ️ @${target.split('@')[0]} non risulta bannato in questo gruppo.`,
      contextInfo: { mentionedJid: [target] }
    }, { quoted: m });
  }

  const prevReason = banned[target]?.reason || 'Non specificato';
  delete banned[target];

  await conn.sendMessage(m.chat, {
    text:
      `✅ *UTENTE SBANNATO*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Motivo ban precedente:* _${prevReason}_\n` +
      `• *Da:* @${m.sender.split('@')[0]}\n\n` +
      `_L'utente può ora rientrare e scrivere normalmente nel gruppo._`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Utente sbannato',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['unban @utente', 'unban <numero>', 'unbanall'];
handler.tags = ['moderazione'];
handler.command = /^(unban|sban|unbanuser|unbanall|sbantutti|clearbans)$/i;
handler.group = true;
handler.admin = true;

export default handler;