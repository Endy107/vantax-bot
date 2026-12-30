// plugin by endy
const handler = async (m, { conn }) => {
  try {
    await conn.groupRevokeInvite(m.chat)

    const inviteCode = await conn.groupInviteCode(m.chat)
    const inviteLink = `https://chat.whatsapp.com/${inviteCode}`

    await conn.reply(m.sender, `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐋𝐈𝐍𝐊 𝐆𝐑𝐔𝐏𝐏𝐎       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

│ 🔗 Nuovo link generato:
│ ${inviteLink}
│
│ 🛡️ Il precedente link è stato revocato.
`.trim(), m)
  } catch (error) {
    console.error('[Vantax reimposta] Errore:', error)
    await m.reply('❌ Impossibile reimpostare il link del gruppo.')
  }
}

handler.help = ['reimposta']
handler.tags = ['admin']
handler.command = ['reimposta', 'revoke', 'rlink']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler