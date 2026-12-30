// plugin by endy
const handler = async (m, { text, usedPrefix, command }) => {
  if (!m.isGroup) return m.reply('Questo comando funziona solo nei gruppi.')

  const chat = global.db.data.chats[m.chat] ||= {}
  const value = text?.trim()
  const currentMessage = chat.sWelcome || '@user è entrato/a nel gruppo @group'
  const status = chat.welcome === true ? 'Attivo' : 'Disattivato'

  if (!value) {
    return m.reply(`
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐖𝐄𝐋𝐂𝐎𝐌𝐄      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 ⚙️ 𝐈𝐌𝐏𝐎𝐒𝐓𝐀𝐙𝐈𝐎𝐍𝐈 」
│ Stato: *${status}*
│ Messaggio: ${currentMessage}
└──────────────────────

Variabili disponibili:
• @user — menziona il nuovo membro
• @group — nome del gruppo
• @count — numero dei membri
• @desc — descrizione del gruppo

Esempi:
• ${usedPrefix + command} Benvenuto/a @user in @group!
• ${usedPrefix + command} on
• ${usedPrefix + command} off
• ${usedPrefix + command} reset
`.trim())
  }

  const action = value.toLowerCase()

  if (action === 'on' || action === 'attiva') {
    chat.welcome = true
    return m.reply('✅ Benvenuto automatico attivato.')
  }

  if (action === 'off' || action === 'disattiva') {
    chat.welcome = false
    return m.reply('🔕 Benvenuto automatico disattivato. Il messaggio personalizzato è stato conservato.')
  }

  if (action === 'reset' || action === 'default') {
    delete chat.sWelcome
    chat.welcome = true
    return m.reply('🔄 Messaggio di benvenuto ripristinato. La funzione è attiva.')
  }

  chat.sWelcome = value
  chat.welcome = true

  return m.reply(`✅ Messaggio di benvenuto salvato e funzione attivata:\n\n${value}`)
}

handler.help = ['setwelcome <testo|on|off|reset>']
handler.tags = ['admin']
handler.command = /^(setwelcome|setbenvenuto)$/i
handler.admin = true
handler.group = true

export default handler