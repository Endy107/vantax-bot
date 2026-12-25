// Plugin Mod-hidetag.js per Vantax-Bot
const handler = async (m, { conn, text, participants, isAdmin, isOwner }) => {
  if (!isAdmin && !isOwner) {
    return m.reply('❌ Solo gli *admin* o l\'*owner* possono usare questo comando.');
  }

  const members = (participants || [])
    .map(p => p.id || p.jid)
    .filter(Boolean);

  if (!members.length) {
    return m.reply('⚠️ Impossibile recuperare la lista dei partecipanti del gruppo.');
  }

  const quoted = m.quoted ? m.quoted : null;
  const contentText = (text || quoted?.text || '').trim();

  
  if (quoted && typeof quoted.download === 'function' && /image|video|sticker|audio|document/i.test(quoted.mtype || '')) {
    try {
      const media = await quoted.download();
      const mtype = quoted.mtype;

      if (mtype === 'imageMessage') {
        return await conn.sendMessage(m.chat, {
          image: media,
          caption: contentText || quoted.caption || '',
          mentions: members
        }, { quoted: m });
      }
      if (mtype === 'videoMessage') {
        return await conn.sendMessage(m.chat, {
          video: media,
          caption: contentText || quoted.caption || '',
          mentions: members
        }, { quoted: m });
      }
      if (mtype === 'stickerMessage') {
        return await conn.sendMessage(m.chat, {
          sticker: media,
          mentions: members
        }, { quoted: m });
      }
      if (mtype === 'audioMessage') {
        return await conn.sendMessage(m.chat, {
          audio: media,
          mimetype: quoted.mimetype || 'audio/mp4',
          ptt: Boolean(quoted.ptt),
          mentions: members
        }, { quoted: m });
      }
      if (mtype === 'documentMessage') {
        return await conn.sendMessage(m.chat, {
          document: media,
          mimetype: quoted.mimetype || 'application/octet-stream',
          fileName: quoted.fileName || 'file',
          caption: contentText || quoted.caption || '',
          mentions: members
        }, { quoted: m });
      }
    } catch (err) {
      console.error('[Mod-hidetag] Errore invio media:', err);
    }
  }

  const message = contentText || '📢 *Avviso importante per tutti i membri!*';

  await conn.sendMessage(m.chat, {
    text: message,
    contextInfo: {
      mentionedJid: members,
      externalAdReply: {
        title: 'Vantax-Bot',
        body: `Avviso gruppo (${members.length} membri)`,
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['hidetag [testo]'];
handler.tags = ['moderazione'];
handler.command = /^(hidetag|totag|htag|tag)$/i;
handler.group = true;
handler.admin = true;

export default handler;