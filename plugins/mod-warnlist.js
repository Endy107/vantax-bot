// Plugin Mod-warnlist.js per Vantax-Bot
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

const handler = async (m, { conn, isAdmin, isOwner }) => {
  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const warns = getChatWarnsMap(m.chat);
  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;

  if (target) {
    const entry = warns[target] || { count: 0, reasons: [] };
    const reasonsText = entry.reasons?.length
      ? entry.reasons.map((r, i) => `${i + 1}. ${r}`).join('\n')
      : '_Nessun motivo registrato_';

    return conn.sendMessage(m.chat, {
      text:
        `⚠️ *DETTAGLIO WARN*\n\n` +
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

  const active = Object.entries(warns)
    .filter(([, data]) => (data?.count || 0) > 0)
    .sort(([, a], [, b]) => (b.count || 0) - (a.count || 0));

  if (!active.length) {
    return m.reply('✅ Nessun utente ha warn attivi in questo gruppo.');
  }

  const lines = active.map(([jid, data], i) => {
    const lastReason = data.reasons?.length ? ` — _${data.reasons[data.reasons.length - 1]}_` : '';
    return `*${i + 1}.* @${jid.split('@')[0]} • *${data.count}/${MAX_WARNS}*${lastReason}`;
  });

  await conn.sendMessage(m.chat, {
    text:
      `📋 *LISTA WARN DEL GRUPPO*\n\n` +
      `${lines.join('\n')}\n\n` +
      `_Totale utenti ammoniti: *${active.length}*_\n` +
      `_Usa \`.warnlist @utente\` per vedere lo storico completo._`,
    contextInfo: {
      mentionedJid: active.map(([jid]) => jid),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Lista Warn',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['warnlist [@utente]'];
handler.tags = ['moderazione'];
handler.command = /^(warnlist|listawarn|warns|checkwarn)$/i;
handler.group = true;
handler.admin = true;

export default handler;