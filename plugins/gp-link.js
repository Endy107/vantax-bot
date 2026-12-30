// plugin by endy
const handler = async (m, { conn }) => {
  try {
    const metadata = await conn.groupMetadata(m.chat)
    const groupName = metadata.subject || 'Gruppo'
    const memberCount = metadata.participants?.length || 0
    const inviteCode = await conn.groupInviteCode(m.chat)
    const inviteLink = `https://chat.whatsapp.com/${inviteCode}`

    let profilePicture = null
    try {
      profilePicture = await conn.profilePictureUrl(m.chat, 'image')
    } catch {}

    const messageText = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐋𝐈𝐍𝐊 𝐆𝐑𝐔𝐏𝐏𝐎       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

│ 👥 Gruppo: *${groupName}*
│ 👤 Membri: *${memberCount}*
│
│ 🔗 ${inviteLink}
`.trim()

    const interactiveButtons = [{
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({
        display_text: '📎 Copia link',
        copy_code: inviteLink
      })
    }]

    if (profilePicture) {
      await conn.sendMessage(m.chat, {
        image: { url: profilePicture },
        caption: messageText,
        interactiveButtons
      }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, {
        text: messageText,
        interactiveButtons
      }, { quoted: m })
    }
  } catch (error) {
    console.error('[Vantax link] Errore:', error)
    await m.reply('❌ Impossibile recuperare il link del gruppo.')
  }
}

handler.help = ['link']
handler.tags = ['gruppo']
handler.command = /^link$/i
handler.group = true
handler.botAdmin = true

export default handler