// plugin by endy
const recentNotices = new Map()

function claimParticipants(chat, participants) {
  const now = Date.now()

  for (const [key, timestamp] of recentNotices) {
    if (now - timestamp > 60_000) recentNotices.delete(key)
  }

  return participants.filter(user => {
    const key = `${chat}:${user}`
    const previous = recentNotices.get(key)

    if (previous && now - previous < 30_000) return false

    recentNotices.set(key, now)
    return true
  })
}

const handler = () => {}

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.messageStubType !== 28) return

  const participants = Array.isArray(m.messageStubParameters)
    ? m.messageStubParameters
    : []

  if (!participants.length) return

  try {
    const chat = global.db?.data?.chats?.[m.chat]
    if (chat?.bye !== true) return

    const leaving = claimParticipants(m.chat, participants)
    if (!leaving.length) return

    for (const user of leaving) {
      if (chat.topBlasphemy) delete chat.topBlasphemy[user]
      if (chat.topUsers) delete chat.topUsers[user]

      if (Array.isArray(chat.whitelist)) {
        chat.whitelist = chat.whitelist.filter(jid => jid !== user)
      }
    }

    let metadata
    try {
      metadata = await conn.groupMetadata(m.chat)
    } catch (error) {
      console.warn(`[Vantax bye] Metadati gruppo non disponibili (${m.chat}):`, error)
    }

    const groupName = metadata?.subject || 'questo gruppo'
    const memberCount = metadata?.participants?.length || 0

    for (const user of leaving) {
      const number = user.split('@')[0]
      const template = chat.sBye || '@user ha lasciato il gruppo @group'

      const text = template
        .replace(/@user/g, `@${number}`)
        .replace(/@group/g, groupName)
        .replace(/@count/g, String(memberCount))

      await conn.sendMessage(m.chat, {
        text: `${text}\n\n👥 Membri rimanenti: ${memberCount}`,
        mentions: [user]
      })
    }
  } catch (error) {
    console.error('[Vantax bye] Errore nel gestore:', error)
  }
}

handler.help = ['bye']
handler.tags = ['group']
handler.command = /^bye$/i

export default handler