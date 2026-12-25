// plugin by endy
const handler = async (m, { conn, isOwner }) => {
  if (!isOwner) return

  const endy = global.owner?.find(
    owner => String(owner?.[1]).toLowerCase() === 'endy'
  )?.[0]

  if (!endy) {
    return conn.reply(m.chat, '❌ Non trovo Endy nella lista owner di config.js.', m)
  }

  const targets = [
    { name: 'Endy', jid: `${String(endy).replace(/\D/g, '')}@s.whatsapp.net` },
    { name: 'Lalla', jid: '393926622858@s.whatsapp.net' }
  ]

  const results = []

  for (const target of targets) {
    try {
      await conn.groupParticipantsUpdate(m.chat, [target.jid], 'promote')
      results.push(`│ ✅ ${target.name}: promozione eseguita`)
    } catch (error) {
      console.error(`Errore nella promozione di ${target.name}:`, error)
      results.push(`│ ❌ ${target.name}: operazione fallita`)
    }
  }

  await conn.sendMessage(m.chat, {
    text: `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│      𝐀𝐃𝐌𝐈𝐍 𝐏𝐑𝐎𝐓𝐎𝐂𝐎𝐋      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

${results.join('\n')}

└─ Verifica che il bot sia admin del gruppo.
`.trim(),
    contextInfo: {
      mentionedJid: targets.map(target => target.jid),
      externalAdReply: {
        title: 'VANTAX // ADMIN SYSTEM',
        body: 'Promozione staff',
        thumbnailUrl: 'https://qu.ax/0eczE',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m })
}

handler.help = ['endy', 'lalla']
handler.tags = ['owner']
handler.command = /^(endy|lalla)$/i
handler.group = true
handler.rowner = true

export default handler