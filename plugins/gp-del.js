// plugin by endy
const handler = async (m, { conn }) => {
  if (!m.quoted) {
    return m.reply('Rispondi al messaggio che vuoi eliminare.')
  }

  const quotedKey =
    m.quoted.fakeObj?.key ||
    m.quoted.vM?.key ||
    m.quoted.key

  if (!quotedKey?.id || !quotedKey.remoteJid) {
    return m.reply('❌ Non riesco a recuperare la chiave del messaggio selezionato.')
  }

  try {
    await conn.sendMessage(m.chat, { delete: quotedKey })
    await conn.sendMessage(m.chat, { delete: m.key })
  } catch (error) {
    console.error('[Vantax] Errore nel comando del:', error)
    await m.reply('❌ Non sono riuscito a eliminare il messaggio. Controlla i permessi del bot.')
  }
}

handler.help = ['del']
handler.tags = ['admin']
handler.command = /^(del|delete)$/i
handler.group = true
handler.mods = true
handler.botAdmin = true

export default handler