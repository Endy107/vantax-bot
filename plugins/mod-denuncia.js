// Plugin Mod-denuncia.js per Vantax-Bot
const memoryReports = global.vantaxReports || (global.vantaxReports = new Map());

function getChatReports(chatId) {
  if (global?.db?.data?.chats) {
    const chat = global.db.data.chats[chatId] || (global.db.data.chats[chatId] = {});
    if (!Array.isArray(chat.reports)) {
      chat.reports = [];
    }
    return chat.reports;
  }

  if (!memoryReports.has(chatId)) {
    memoryReports.set(chatId, []);
  }
  return memoryReports.get(chatId);
}

function getOwnerJids(conn) {
  const raw = Array.isArray(global?.owner) ? global.owner : [];
  const list = raw
    .map(entry => (Array.isArray(entry) ? entry[0] : entry))
    .map(v => String(v || '').replace(/[^0-9]/g, ''))
    .filter(Boolean)
    .map(num => `${num}@s.whatsapp.net`);

  if (conn?.user?.jid) {
    list.push(conn.user.jid);
  }
  return [...new Set(list)];
}

const handler = async (m, { conn, args, command, participants, isAdmin, isOwner }) => {
  const cmd = command.toLowerCase();
  const reports = getChatReports(m.chat);

  if (cmd === 'denuncelist' || cmd === 'listadenunce' || cmd === 'reportlist') {
    if (!isAdmin && !isOwner) {
      return m.reply('❌ Solo gli *admin* o l\'*owner* possono visualizzare le segnalazioni.');
    }

    if (!reports.length) {
      return m.reply('ℹ️ Nessuna segnalazione registrata in questo gruppo.');
    }

    const recent = reports.slice(-10).reverse();
    const lines = recent.map((r, i) => {
      const targetTag = r.target ? `@${r.target.split('@')[0]}` : 'messaggio/gruppo';
      const dateStr = new Date(r.at).toLocaleString('it-IT', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      return `*${i + 1}.* ${targetTag} — _${r.reason}_ (${dateStr})`;
    });

    const mentions = recent.map(r => r.target).filter(Boolean);

    return conn.sendMessage(m.chat, {
      text: `📋 *ULTIME SEGNALAZIONI*\n\n${lines.join('\n')}`,
      contextInfo: {
        mentionedJid: mentions,
        externalAdReply: {
          title: 'Vantax-Bot',
          body: 'Registro Denunce',
          thumbnailUrl: 'https://qu.ax/TfUj.jpg',
          sourceUrl: '',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });
  }

  const target = m.mentionedJid?.[0] || m.quoted?.sender || null;
  const reason = args.filter(a => !a.startsWith('@')).join(' ').trim();

  if (!target && !reason && !m.quoted) {
    return m.reply(
      '⚠️ Specifica un motivo o menziona/rispondi a un utente da segnalare.\n' +
      'Esempio: `.denuncia @utente spam nei commenti`'
    );
  }

  const finalReason =
    reason ||
    (m.quoted?.text ? `Messaggio citato: "${m.quoted.text.slice(0, 120)}"` : 'Segnalazione allo staff');

  const groupMeta = m.isGroup
    ? await conn.groupMetadata(m.chat).catch(() => null)
    : null;
  const groupName = groupMeta?.subject || 'Gruppo';

  const reportEntry = {
    id: `REP-${Date.now().toString(36).toUpperCase()}`,
    by: m.sender,
    target,
    reason: finalReason,
    at: Date.now()
  };
  reports.push(reportEntry);

  const adminJids = (participants || [])
    .filter(p => p.admin === 'admin' || p.admin === 'superadmin')
    .map(p => p.id || p.jid)
    .filter(Boolean);

  const notifyJids = [...new Set([...adminJids, ...getOwnerJids(conn)])].filter(
    jid => jid && jid !== m.sender
  );

  const staffText =
    `🚨 *NUOVA DENUNCIA / SEGNALAZIONE*\n\n` +
    `• *ID:* \`${reportEntry.id}\`\n` +
    `• *Gruppo:* ${groupName}\n` +
    `• *Segnalato da:* @${m.sender.split('@')[0]}\n` +
    `• *Utente:* ${target ? `@${target.split('@')[0]}` : '_Non specificato_'}\n` +
    `• *Motivo:* ${finalReason}`;

  const staffMentions = [m.sender, ...(target ? [target] : [])];

  let delivered = 0;
  for (const jid of notifyJids) {
    try {
      await conn.sendMessage(jid, {
        text: staffText,
        contextInfo: {
          mentionedJid: staffMentions,
          externalAdReply: {
            title: 'Vantax-Bot',
            body: `Denuncia ${reportEntry.id}`,
            thumbnailUrl: 'https://qu.ax/TfUj.jpg',
            sourceUrl: '',
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      });
      delivered += 1;
    } catch {
      
    }
  }

  await conn.sendMessage(m.chat, {
    text:
      `✅ *SEGNALAZIONE INVIATA*\n\n` +
      `• *ID:* \`${reportEntry.id}\`\n` +
      `• *Utente:* ${target ? `@${target.split('@')[0]}` : '_Messaggio/Gruppo_'}\n` +
      `• *Motivo:* ${finalReason}\n` +
      `• *Staff avvisato:* ${delivered > 0 ? `*${delivered}* destinatari` : 'Registrata nello storico'}`,
    contextInfo: {
      mentionedJid: target ? [target] : [],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Denuncia registrata',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['denuncia @utente [motivo]', 'denuncelist'];
handler.tags = ['moderazione'];
handler.command = /^(denuncia|segnala|report|denuncelist|listadenunce|reportlist)$/i;
handler.group = true;

export default handler;