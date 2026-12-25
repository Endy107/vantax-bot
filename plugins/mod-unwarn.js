// Plugin Mod-unwarn.js per Vantax-Bot
const MAX_WARNS = 3;
const memoryWarns = global.vantaxWarns || (global.vantaxWarns = new Map());

function getChatWarnsMap(chatId) {
  if (global?.db?.data?.chats) {
    const chat = global.db.data.chats[chatId] || (global.db.data.chats[chatId] = {});
    if (!chat.warns || typeof chat.warns !== 'object') {
      chat.warns = {};
    }
    return chat.warns;
  }

  if (!memoryWarns.has(chatId)) {
    memoryWarns.set(chatId, {});
  }
  return memoryWarns.get(chatId);
}

const handler = async (m, { conn, args, command, isAdmin, isOwner }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const warns = getChatWarnsMap(m.chat);

  if (cmd === 'unwarnall' || cmd === 'clearwarns' || cmd === 'azzeraWarn'.toLowerCase()) {
    const keys = Object.keys(warns);
    if (!keys.length) {
      return m.reply('ℹ️ Non ci sono warn attivi da azzerare in questo gruppo.');
    }

    for (const jid of keys) {
      delete warns[jid];
    }

    return conn.sendMessage(m.chat, {
      text:
        `🧹 *WARN DEL GRUPPO AZZERATI*\n\n` +
        `• *Utenti ripuliti:* *${keys.length}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Reset warn completato',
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
    return m.reply('⚠️ Menziona un utente o rispondi a un suo messaggio.\nEsempio: `.unwarn @utente` oppure `.unwarn @utente all`');
  }

  const entry = warns[target];
  if (!entry || entry.count <= 0) {
    return conn.sendMessage(m.chat, {
      text: `ℹ️ @${target.split('@')[0]} non ha warn da rimuovere.`,
      contextInfo: { mentionedJid: [target] }
    }, { quoted: m });
  }

  const removeAll = args.some(a => /^(all|tutti|reset)$/i.test(a));

  if (removeAll) {
    const removed = entry.count;
    delete warns[target];

    return conn.sendMessage(m.chat, {
      text:
        `✅ *TUTTI I WARN RIMOSSI*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Warn rimossi:* *${removed}*\n` +
        `• *Warn attuali:* *0/${MAX_WARNS}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [target, m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Storico warn azzerato',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  entry.count = Math.max(0, entry.count - 1);
  if (Array.isArray(entry.reasons) && entry.reasons.length) {
    entry.reasons.pop();
  }

  const remaining = entry.count;
  if (remaining === 0) {
    delete warns[target];
  }

  await conn.sendMessage(m.chat, {
    text:
      `✅ *WARN RIMOSSO*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Warn attuali:* *${remaining}/${MAX_WARNS}*\n` +
      `• *Da:* @${m.sender.split('@')[0]}`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Warn ${remaining}/${MAX_WARNS}`,
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['unwarn @utente [all]', 'unwarnall'];
handler.tags = ['moderazione'];
handler.command = /^(unwarn|delwarn|rimuoviwarn|unwarnall|clearwarns|azzerawarn)$/i;
handler.group = true;
handler.admin = true;

export default handler;