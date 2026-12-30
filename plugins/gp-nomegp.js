// plugin by endy
const handler = async (m, { conn, args }) => {
  if (!m.isGroup) {
    return m.reply('❌ Questo comando funziona solo nei gruppi.')
  }

  if (!args?.length) {
    return m.reply(`
⚠️ Indica il nuovo nome del gruppo.

Esempio:
.nomegp VANTAX COMMUNITY
`.trim())
  }

  const newName = args.join(' ').trim()

  if (newName.length > 100) {
    return m.reply('❌ Il nome del gruppo non può superare i 100 caratteri.')
  }

  try {
    await conn.groupUpdateSubject(m.chat, newName)

    await conn.sendMessage(m.chat, {
      text: `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐍𝐎𝐌𝐄 𝐀𝐆𝐆𝐈𝐎𝐑𝐍𝐀𝐓𝐎       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

│ ✅ Nuovo nome: *${newName}*
│ 🛡️ Modifica completata.
`.trim()
    }, { quoted: m })
  } catch (error) {
    console.error('[Vantax nomegruppo] Errore:', error)
    await m.reply('❌ Non è stato possibile modificare il nome del gruppo.')
  }
}

handler.help = ['nomegp <nome>']
handler.tags = ['admin']
handler.command = /^(nomegp|setnomegp)$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler