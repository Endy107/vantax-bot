// plugin by endy
const handler = m => m

const ZALGO_REGEX = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]{3,}/g

function extractText(m) {
  if (!m) return ''

  let text = m.text || m.caption || ''
  const poll = m.message?.pollCreationMessageV3 || m.message?.pollCreationMessage

  if (poll?.name) {
    text += ` ${poll.name}`
    for (const option of poll.options || []) {
      text += ` ${option.optionName || ''}`
    }
  }

  return text
}

handler.before = async function (m, { conn, isAdmin, isBotAdmin, isOwner }) {
  if (!m.isGroup || !m.sender || m.key?.fromMe || m.isBaileys) return true

  const chat = global.db?.data?.chats?.[m.chat]
  if (!chat?.antitrava) return true

  if (isAdmin || isOwner) return true

  const ownerJids = (global.owner || [])
    .filter(owner => owner?.[0])
    .map(owner => `${String(owner[0]).replace(/\D/g, '')}@s.whatsapp.net`)

  const botJid = conn.user?.id
    ? `${conn.user.id.split(':')[0]}@s.whatsapp.net`
    : null

  if (ownerJids.includes(m.sender) || m.sender === botJid) return true

  const text = extractText(m)
  if (!text) return true

  const isTooLong = text.length > 4000
  const zalgoMatches = text.match(ZALGO_REGEX) || []
  const isZalgo = zalgoMatches.length > 5

  if (!isTooLong && !isZalgo) return true

  let deleted = false
  let removed = false

  if (isBotAdmin) {
    try {
      await conn.sendMessage(m.chat, { delete: m.key })
      deleted = true
    } catch (error) {
      console.error('[Vantax anti-trava] Impossibile eliminare il messaggio:', error)
    }

    try {
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove')
      removed = true
    } catch (error) {
      console.error('[Vantax anti-trava] Impossibile rimuovere l’utente:', error)
    }
  }

  const reason = isTooLong
    ? 'Messaggio eccessivamente lungo'
    : 'Caratteri Zalgo rilevati'

  const actions = [
    deleted ? 'Messaggio eliminato' : 'Messaggio non eliminato',
    removed ? 'Utente rimosso dal gruppo' : 'Utente non rimosso'
  ]

  await conn.sendMessage(m.chat, {
    text: `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│     𝐀𝐍𝐓𝐈-𝐓𝐑𝐀𝐕𝐀 𝐀𝐋𝐄𝐑𝐓      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 🛡️ 𝐏𝐑𝐎𝐓𝐄𝐙𝐈𝐎𝐍𝐄 」
│ Utente: @${m.sender.split('@')[0]}
│ Rilevamento: *${reason}*
│ Azioni:
${actions.map(action => `│ • ${action}`).join('\n')}
└──────────────────────

       𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐒𝐈𝐂𝐔𝐑𝐄𝐙𝐙𝐀
`.trim(),
    mentions: [m.sender]
  })
}

handler.help = ['antitrava']
handler.tags = ['anti']
handler.command = /^antitrava$/i

export default handler