// Plugin Mod-smuta.js per Vantax-Bot
const memoryMutes = global.vantaxMutes || (global.vantaxMutes = new Map());

function getChatMuteMap(chatId) {
  if (global?.db?.data?.chats) {
    const chat = global.db.data.chats[chatId] || (global.db.data.chats[chatId] = {});
    if (!chat.mutedUsers || typeof chat.mutedUsers !== 'object') {
      chat.mutedUsers = {};
    }
    return chat.mutedUsers;
  }

  if (!memoryMutes.has(chatId)) {
    memoryMutes.set(chatId, {});
  }
  return memoryMutes.get(chatId);
}

const handler = async (m, { conn, command, isAdmin, isOwner, isBotAdmin }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  if (!isBotAdmin) {
    return m.reply('⚠️ Devo essere *admin* del gruppo per gestire i permessi di moderazione.');
  }

  const muted = getChatMuteMap(m.chat);

  if (cmd === 'smutaall' || cmd === 'smutatutti' || cmd === 'unmuteall') {
    const entries = Object.keys(muted);
    if (!entries.length) {
      return m.reply('ℹ️ Non ci sono utenti mutati da smutare in questo gruppo.');
    }

    for (const jid of entries) {
      delete muted[jid];
    }

    return conn.sendMessage(m.chat, {
      text:
        `🔊 *TUTTI GLI UTENTI SMUTATI*\n\n` +
        `• *Utenti sbloccati:* *${entries.length}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Smute di massa completato',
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
    null;

  if (!target) {
    return m.reply('⚠️ Menziona un utente o rispondi a un suo messaggio.\nEsempio: `.smuta @utente` oppure `.smutaall`');
  }

  if (!muted[target]) {
    return conn.sendMessage(m.chat, {
      text: `ℹ️ @${target.split('@')[0]} non risulta mutato in questo gruppo.`,
      contextInfo: {
        mentionedJid: [target]
      }
    }, { quoted: m });
  }

  delete muted[target];

  await conn.sendMessage(m.chat, {
    text:
      `🔊 *UTENTE SMUTATO*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Da:* @${m.sender.split('@')[0]}\n\n` +
      `_Può tornare a scrivere normalmente nel gruppo._`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Utente smutato',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['smuta @utente', 'smutaall'];
handler.tags = ['moderazione'];
handler.command = /^(smuta|unmute|smutaall|smutatutti|unmuteall)$/i;
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;