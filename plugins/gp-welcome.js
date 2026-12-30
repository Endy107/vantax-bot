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
  if (!m.isGroup || ![27, 31].includes(m.messageStubType)) return

  const participants = Array.isArray(m.messageStubParameters)
    ? m.messageStubParameters
    : []

  if (!participants.length) return

  try {
    const chat = global.db?.data?.chats?.[m.chat]
    if (chat?.welcome !== true) return

    const newMembers = claimParticipants(m.chat, participants)
    if (!newMembers.length) return

    let metadata
    try {
      metadata = await conn.groupMetadata(m.chat)
    } catch (error) {
      console.error(`[Vantax welcome] Errore recupero metadati (${m.chat}):`, error)
      return
    }

    const groupName = metadata.subject || 'il gruppo'
    const memberCount = metadata.participants?.length || 0
    const description = metadata.desc || 'Nessuna descrizione'

    for (const user of newMembers) {
      const number = user.split('@')[0]
      let userName = number

      try {
        userName = await conn.getName(user) || number
      } catch {
        // Usa il numero come nome se il profilo non è disponibile.
      }

      const template = chat.sWelcome ||
        'Ciao @user, benvenuto/a in @group!'

      const welcomeText = template
        .replace(/@user/g, `@${number}`)
        .replace(/@group/g, groupName)
        .replace(/@count/g, String(memberCount))
        .replace(/@desc/g, description)

      try {
        await conn.sendMessage(m.chat, {
          text: `╭━━━〔 𝐕𝐀𝐍𝐓𝐀𝐗 〕━━━╮\n${welcomeText}\n\n👥 Membri attuali: ${memberCount}\n╰━━━━━━━━━━━━━━━━━━╯`,
          mentions: [user]
        })
      } catch (error) {
        console.error(`[Vantax welcome] Invio fallito per ${user} in ${m.chat}:`, error)
      }
    }
  } catch (error) {
    console.error('[Vantax welcome] Errore nel gestore:', error)
  }
}

export default handler