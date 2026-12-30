// plugin by endy
const handler = async (m, { conn, text }) => {
  let target = m.mentionedJid?.[0] || m.quoted?.sender

  const input = text?.replace(/@/g, '').replace(/[\s+-]/g, '').trim()

  if (!target && /^\d{5,}$/.test(input || '')) {
    target = `${input}@s.whatsapp.net`
  }

  if (!target) target = m.sender

  const botJid = conn.user?.jid
    ? String(conn.user.jid).replace(/:\d+@/, '@')
    : null
  const targetJid = String(target).replace(/:\d+@/, '@')

  if (botJid && targetJid === botJid) {
    return conn.sendMessage(m.chat, {
      text: '🚫 Non posso ottenere la foto profilo del bot.'
    }, { quoted: m })
  }

  try {
    const profilePicture = await conn.profilePictureUrl(targetJid, 'image')

    await conn.sendMessage(m.chat, {
      image: { url: profilePicture },
      caption: `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐏𝐑𝐎𝐅𝐈𝐋𝐎      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

│ 👤 Utente: @${targetJid.split('@')[0]}
│ 📸 Foto profilo recuperata
`.trim(),
      mentions: [targetJid]
    }, { quoted: m })
  } catch (error) {
    await conn.sendMessage(m.chat, {
      text: `│ 🚫 @${targetJid.split('@')[0]} non ha una foto profilo disponibile.`,
      mentions: [targetJid]
    }, { quoted: m })
  }
}

handler.command = /^(pic)$/i
handler.tags = ['group']
handler.help = ['pic']
handler.group = true
handler.admin = false

export default handler