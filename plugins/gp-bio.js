// plugin by endy
const handler = async (m, { conn, args }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')

  const description = args?.join(' ').trim()
  if (!description) {
    return conn.sendMessage(m.chat, {
      text: 'Esempio: .bio Questa è la descrizione del gruppo.'
    }, { quoted: m })
  }

  try {
    await conn.groupUpdateDescription(m.chat, description)

    await conn.sendMessage(m.chat, {
      text: `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐁𝐈𝐎 𝐀𝐆𝐆𝐈𝐎𝐑𝐍𝐀𝐓𝐀       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

│ ✅ Descrizione modificata con successo
│ 🛡️ Potere del Vantax Staff attivo
`.trim()
    }, { quoted: m })
  } catch (error) {
    console.error('[Vantax] Errore modifica descrizione:', error)
    await conn.sendMessage(m.chat, {
      text: '⚠️ Impossibile modificare la descrizione. Verifica che il bot sia amministratore del gruppo.'
    }, { quoted: m })
  }
}

handler.help = ['bio <descrizione>']
handler.tags = ['admin']
handler.command = /^(bio)$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler