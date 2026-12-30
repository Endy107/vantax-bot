// plugin by endy
const MAX_REPETITIONS = 30
const DEFAULT_REPETITIONS = 10
const SEND_INTERVAL_MS = 300

const handler = async (m, { conn, text, participants, isOwner }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')

  const senderNumber = String(m.sender || '').split('@')[0].split(':')[0].replace(/\D/g, '')
  const owners = (global.owner || []).map(owner =>
    String(Array.isArray(owner) ? owner[0] : owner).replace(/\D/g, '')
  )
  const isBotOwner = isOwner || m.isOwner || owners.includes(senderNumber)

  if (!isBotOwner) {
    return m.reply('⛔ Solo un owner del bot può usare questo comando.')
  }

  if (!Array.isArray(participants) || participants.length === 0) {
    return m.reply('❌ Non riesco a recuperare i partecipanti del gruppo.')
  }

  const input = String(text || '').trim()
  const tokens = input ? input.split(/\s+/) : []
  const hasCount = /^\d+$/.test(tokens[0] || '')

  const count = hasCount
    ? Number.parseInt(tokens[0], 10)
    : DEFAULT_REPETITIONS

  const messageText = hasCount
    ? tokens.slice(1).join(' ').trim()
    : input

  if (count < 1 || count > MAX_REPETITIONS) {
    return m.reply(`⚠️ Il numero di invii deve essere compreso tra 1 e ${MAX_REPETITIONS}.`)
  }

  if (!messageText && !m.quoted) {
    return m.reply(
      `⚠️ Scrivi il messaggio da inviare o rispondi a un messaggio.\nEsempio: ${count} Ciao a tutti!`
    )
  }

  const botNumber = String(conn.user?.jid || conn.user?.id || '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '')

  const users = [...new Set(
    participants
      .filter(Boolean)
      .filter(user => {
        const ids = [user.id, user.jid, user.phoneNumber]
          .filter(Boolean)
          .map(value => String(value).split('@')[0].split(':')[0].replace(/\D/g, ''))

        return !botNumber || !ids.includes(botNumber)
      })
      .map(user => user.id || user.jid || user.phoneNumber)
      .filter(Boolean)
      .map(jid => conn.decodeJid?.(jid) || jid)
  )]

  if (!users.length) return m.reply('❌ Non ci sono membri da menzionare.')

  const quoted = m.quoted
  const type = quoted?.mtype
  const mentions = users
  const caption = messageText || quoted?.text || users.map(jid => `@${jid.split('@')[0]}`).join(' ')

  let media
  if (quoted && ['imageMessage', 'videoMessage', 'stickerMessage'].includes(type)) {
    try {
      media = await quoted.download()
    } catch (error) {
      console.error('[Vantax bigtag] Download del messaggio citato fallito:', error)
      return m.reply('❌ Non sono riuscito a scaricare il contenuto citato.')
    }

    if (!media) return m.reply('❌ Il contenuto citato non è disponibile.')
  }

  try {
    for (let index = 0; index < count; index++) {
      if (quoted && type === 'imageMessage') {
        await conn.sendMessage(m.chat, {
          image: media,
          caption,
          mentions
        }, { quoted: m })
      } else if (quoted && type === 'videoMessage') {
        await conn.sendMessage(m.chat, {
          video: media,
          caption,
          mentions
        }, { quoted: m })
      } else if (quoted && type === 'stickerMessage') {
        await conn.sendMessage(m.chat, { sticker: media }, { quoted: m })
        await conn.sendMessage(m.chat, {
          text: caption,
          mentions
        })
      } else {
        await conn.sendMessage(m.chat, {
          text: caption,
          mentions
        }, { quoted: m })
      }

      if (index < count - 1) {
        await new Promise(resolve => setTimeout(resolve, SEND_INTERVAL_MS))
      }
    }
  } catch (error) {
    console.error('[Vantax bigtag] Invio fallito:', error)
    return m.reply('❌ Si è verificato un errore durante gli invii.')
  }
}

handler.help = ['bigtag [numero] <testo>']
handler.tags = ['owner']
handler.command = /^bigtag$/i
handler.group = true
handler.owner = true

export default handler