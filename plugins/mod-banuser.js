// Plugin Mod-banuser.js per Vantax-Bot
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

const handler = async (m, { conn, args, command, isAdmin, isOwner, isBotAdmin }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const banned = getChatBanMap(m.chat);

  if (cmd === 'banlist' || cmd === 'bannati' || cmd === 'listaban') {
    const entries = Object.entries(banned);
    if (!entries.length) {
      return m.reply('✅ Nessun utente è attualmente bannato in questo gruppo.');
    }

    const lines = entries.map(([jid, data], i) => {
      const reason = data?.reason ? ` — _${data.reason}_` : '';
      return `*${i + 1}.* @${jid.split('@')[0]}${reason}`;
    });

    return conn.sendMessage(m.chat, {
      text: `🚫 *UTENTI BANNATI*\n\n${lines.join('\n')}\n\n_Totale: *${entries.length}*_`,
      contextInfo: {
        mentionedJid: entries.map(([jid]) => jid),
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Lista Ban',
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
    return m.reply(`⚠️ Menziona un utente o rispondi a un suo messaggio.\nEsempio: \`.${cmd} @utente motivo\``);
  }

  if (target === conn.user?.jid) {
    return m.reply('❌ Non posso bannare me stesso.');
  }

  if (cmd === 'unban' || cmd === 'sban' || cmd === 'unbanuser') {
    if (!banned[target]) {
      return conn.sendMessage(m.chat, {
        text: `ℹ️ @${target.split('@')[0]} non risulta bannato in questo gruppo.`,
        contextInfo: { mentionedJid: [target] }
      }, { quoted: m });
    }

    delete banned[target];

    return conn.sendMessage(m.chat, {
      text:
        `✅ *UTENTE SBANNATO*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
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
  }

  const reason =
    args.filter(a => !a.startsWith('@')).join(' ').trim() ||
    'Violazione grave delle regole';

  banned[target] = {
    by: m.sender,
    at: Date.now(),
    reason
  };

  let kicked = false;
  if (isBotAdmin) {
    try {
      await conn.groupParticipantsUpdate(m.chat, [target], 'remove');
      kicked = true;
    } catch (err) {
      console.error('[Mod-banuser] Errore rimozione utente:', err);
    }
  }

  await conn.sendMessage(m.chat, {
    text:
      `🚫 *UTENTE BANNATO*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Motivo:* ${reason}\n` +
      `• *Da:* @${m.sender.split('@')[0]}\n` +
      `• *Rimozione:* ${kicked ? 'Espulso dal gruppo' : 'In lista ban (bot non admin)'}`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Utente bannato',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.before = async function (m, { conn, isAdmin, isOwner, isBotAdmin }) {
  if (!m.isGroup || m.key?.fromMe || isAdmin || isOwner) return;

  const banned = getChatBanMap(m.chat);
  if (!banned[m.sender]) return;

  if (isBotAdmin) {
    try {
      await conn.sendMessage(m.chat, { delete: m.key });
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove');
    } catch (err) {
      console.error('[Mod-banuser] Errore blocco utente bannato:', err);
    }
  }
};

handler.help = ['ban @utente [motivo]', 'unban @utente', 'banlist'];
handler.tags = ['moderazione'];
handler.command = /^(ban|banuser|kick|unban|sban|unbanuser|banlist|bann