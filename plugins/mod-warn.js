// Plugin Mod-warn.js per Vantax-Bot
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

const handler = async (m, { conn, args, command, isAdmin, isOwner, isBotAdmin }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const warns = getChatWarnsMap(m.chat);

  if (cmd === 'warnlist' || cmd === 'warns' || cmd === 'checkwarn') {
    const target = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
    const entry = warns[target] || { count: 0, reasons: [] };

    const reasonsText = entry.reasons.length
      ? entry.reasons.map((r, i) => `${i + 1}. ${r}`).join('\n')
      : '_Nessun motivo registrato_';

    return conn.sendMessage(m.chat, {
      text:
        `⚠️ *STATO WARN*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Avvertimenti:* *${entry.count}/${MAX_WARNS}*\n` +
        `• *Storico:*\n${reasonsText}`,
      contextInfo: {
        mentionedJid: [target],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Sistema Warn',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;
  if (!target) {
    return m.reply(`⚠️ Menziona un utente o rispondi a un suo messaggio.\nEsempio: \`.${cmd} @utente spam\``);
  }

  if (target === conn.user?.jid) {
    return m.reply('❌ Non posso assegnare warn a me stesso.');
  }

  if (cmd === 'unwarn' || cmd === 'delwarn' || cmd === 'rimuoviwarn') {
    const entry = warns[target];
    if (!entry || entry.count <= 0) {
      return conn.sendMessage(m.chat, {
        text: `ℹ️ @${target.split('@')[0]} non ha warn da rimuovere.`,
        contextInfo: { mentionedJid: [target] }
      }, { quoted: m });
    }

    entry.count = Math.max(0, entry.count - 1);
    entry.reasons.pop();
    if (entry.count === 0) {
      delete warns[target];
    }

    return conn.sendMessage(m.chat, {
      text:
        `✅ *WARN RIMOSSO*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Warn attuali:* *${entry.count || 0}/${MAX_WARNS}*\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
      contextInfo: {
        mentionedJid: [target, m.sender],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Warn rimosso',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const reason =
    args.filter(a => !a.startsWith('@')).join(' ').trim() ||
    'Violazione delle regole del gruppo';

  const current = warns[target] || { count: 0, reasons: [] };
  current.count += 1;
  current.reasons.push(reason);
  warns[target] = current;

  if (current.count >= MAX_WARNS) {
    delete warns[target];

    let kicked = false;
    if (isBotAdmin) {
      try {
        await conn.groupParticipantsUpdate(m.chat, [target], 'remove');
        kicked = true;
      } catch (err) {
        console.error('[Mod-warn] Errore rimozione utente:', err);
      }
    }

    return conn.sendMessage(m.chat, {
      text:
        `🚫 *LIMITE WARN RAGGIUNTO (${MAX_WARNS}/${MAX_WARNS})*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Ultimo motivo:* ${reason}\n` +
        `• *Azione:* ${kicked ? 'Rimosso dal gruppo' : 'Impossibile rimuovere (verifica permessi bot)'}`,
      contextInfo: {
        mentionedJid: [target],
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Utente espulso per warn',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  await conn.sendMessage(m.chat, {
    text:
      `⚠️ *AVVERTIMENTO (WARN)*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Warn:* *${current.count}/${MAX_WARNS}*\n` +
      `• *Motivo:* ${reason}\n` +
      `• *Da:* @${m.sender.split('@')[0]}`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Warn ${current.count}/${MAX_WARNS}`,
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['warn @utente [motivo]', 'unwarn @utente', 'warnlist [@utente]'];
handler.tags = ['moderazione'];
handler.command = /^(warn|avvisa|unwarn|delwarn|rimuoviwarn|warnlist|warns|checkwarn)$/i;
handler.group = true;
handler.admin = true;

export default handler;