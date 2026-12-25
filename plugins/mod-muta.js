// Plugin Mod-muta.js per Vantax-Bot
const memoryMutes = global.vantaxMutes || (global.vantaxMutes = new Map());

function parseDuration(input = '') {
  const match = input.trim().toLowerCase().match(/^(\d+)\s*(s|m|h|d)$/);
  if (!match) return null;

  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };
  return value * multipliers[unit];
}

function formatDuration(ms) {
  if (!ms || ms <= 0) return 'permanente';
  const totalSec = Math.ceil(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const totalMin = Math.ceil(totalSec / 60);
  if (totalMin < 60) return `${totalMin}m`;
  const totalHours = Math.ceil(totalMin / 60);
  if (totalHours < 24) return `${totalHours}h`;
  return `${Math.ceil(totalHours / 24)}d`;
}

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

function isMuted(chatId, userId) {
  const muted = getChatMuteMap(chatId);
  const entry = muted[userId];
  if (!entry) return false;

  if (entry.expiresAt && Date.now() >= entry.expiresAt) {
    delete muted[userId];
    return false;
  }
  return true;
}

const handler = async (m, { conn, args, command, isAdmin, isOwner, isBotAdmin }) => {
  const cmd = command.toLowerCase();

  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  if (!isBotAdmin) {
    return m.reply('⚠️ Devo essere *admin* del gruppo per poter eliminare i messaggi degli utenti mutati.');
  }

  const muted = getChatMuteMap(m.chat);

  if (cmd === 'mutelist' || cmd === 'mutati' || cmd === 'listamuti') {
    const active = Object.entries(muted).filter(([jid]) => isMuted(m.chat, jid));
    if (!active.length) {
      return m.reply('✅ Nessun utente è attualmente mutato in questo gruppo.');
    }

    const lines = active.map(([jid, data], i) => {
      const remaining = data.expiresAt ? formatDuration(data.expiresAt - Date.now()) : 'permanente';
      return `*${i + 1}.* @${jid.split('@')[0]} — _${remaining}_`;
    });

    return conn.sendMessage(m.chat, {
      text: `🔇 *UTENTI MUTATI*\n\n${lines.join('\n')}`,
      contextInfo: {
        mentionedJid: active.map(([jid]) => jid),
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Moderazione Gruppo',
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
    return m.reply(`⚠️ Menziona un utente o rispondi a un suo messaggio.\nEsempio: \`.${cmd} @utente 10m\``);
  }

  if (target === conn.user?.jid) {
    return m.reply('❌ Non posso mutare me stesso.');
  }

  if (cmd === 'smuta' || cmd === 'unmute') {
    if (!muted[target]) {
      return m.reply(`ℹ️ @${target.split('@')[0]} non è mutato.`, null, {
        mentions: [target]
      });
    }

    delete muted[target];
    return conn.sendMessage(m.chat, {
      text:
        `🔊 *UTENTE SMUTATO*\n\n` +
        `• *Utente:* @${target.split('@')[0]}\n` +
        `• *Da:* @${m.sender.split('@')[0]}`,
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
  }

  const durationArg = args.find(a => /^\d+\s*(s|m|h|d)$/i.test(a));
  const durationMs = durationArg ? parseDuration(durationArg) : null;
  const expiresAt = durationMs ? Date.now() + durationMs : null;

  muted[target] = {
    by: m.sender,
    at: Date.now(),
    expiresAt
  };

  const durationLabel = durationMs ? formatDuration(durationMs) : 'permanente';

  await conn.sendMessage(m.chat, {
    text:
      `🔇 *UTENTE MUTATO*\n\n` +
      `• *Utente:* @${target.split('@')[0]}\n` +
      `• *Durata:* *${durationLabel}*\n` +
      `• *Da:* @${m.sender.split('@')[0]}\n\n` +
      `_Tutti i suoi messaggi in questo gruppo verranno eliminati automaticamente._`,
    contextInfo: {
      mentionedJid: [target, m.sender],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Mutato (${durationLabel})`,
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
  if (!isBotAdmin) return;

  if (!isMuted(m.chat, m.sender)) return;

  try {
    await conn.sendMessage(m.chat, { delete: m.key });
  } catch (err) {
    console.error('[Mod-muta] Errore eliminazione messaggio:', err);
  }
};

handler.help = ['muta @utente [10m|2h|1d]', 'smuta @utente', 'mutelist'];
handler.tags = ['moderazione'];
handler.command = /^(muta|mute|smuta|unmute|mutelist|mutati|listamuti)$/i;
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;