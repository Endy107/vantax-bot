// plugin by endy
const handler = async (m, { text, usedPrefix, command }) => {
  if (!m.isGroup) return m.reply('Questo comando funziona solo nei gruppi.')

  const chat = global.db.data.chats[m.chat] ||= {}
  const value = text?.trim()
  const currentMessage = chat.sBye || '@user ha lasciato il gruppo @group'
  const status = chat.bye === true ? 'Attivo' : 'Disattivato'

  if (!value) {
    return m.reply(`
╭━━━━━━━━━━━━━━━━━━━━━━╮
│       𝐕𝐀𝐍𝐓𝐀𝐗 𝐀𝐃𝐃𝐈𝐎       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 ⚙️ 𝐈𝐌𝐏𝐎𝐒𝐓𝐀𝐙𝐈𝐎𝐍𝐈 」
│ Stato: *${status}*
│ Messaggio: ${currentMessage}
└──────────────────────

Variabili disponibili:
• @user — menziona l’utente
• @group — nome del gruppo
• @count — numero dei membri

Esempi:
• ${usedPrefix + command} Addio @user, ci mancherai!
• ${usedPrefix + command} on
• ${usedPrefix + command} off
• ${usedPrefix + command} reset
`.trim())
  }

  const action = value.toLowerCase()

  if (action === 'on' || action === 'attiva') {
    chat.bye = true
    return m.reply('✅ Messaggio di addio automatico attivato.')
  }

  if (action === 'off' || action === 'disattiva') {
    chat.bye = false
    return m.reply('🔕 Messaggio di addio disattivato. Il testo personalizzato è stato conservato.')
  }

  if (action === 'reset' || action === 'default') {
    delete chat.sBye
    chat.bye = true
    return m.reply('🔄 Messaggio di addio ripristinato. La funzione è attiva.')
  }

  chat.sBye = value
  chat.bye = true

  return m.reply(`✅ Messaggio di addio salvato e funzione attivata:\n\n${value}`)
}

handler.help = ['setbye <testo|on|off|reset>']
handler.tags = ['admin']
handler.command = /^(setbye|setaddio)$/i
handler.admin = true
handler.group = true

export default handler