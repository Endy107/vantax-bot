// plugin by endy
import fs from 'fs'

const GIF_PATH = './icone/kick.mp4'
const PROTETTI = ['393501989497']

const cleanJid = jid => String(jid || '').replace(/:\d+@/, '@')
const digitsOf = jid => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

const handler = async (m, { conn, participants, isBotAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')
  if (!isBotAdmin) return m.reply('❌ Vantax deve essere amministratore del gruppo.')

  const user = m.mentionedJid?.[0] || m.quoted?.sender
  if (!user) {
    return m.reply('Menziona chi vuoi rimuovere o rispondi a un suo messaggio.')
  }

  const target = cleanJid(user)
  const botJid = cleanJid(conn.user?.jid || conn.user?.id)
  const participantList = participants || []

  const globalOwners = (global.owner || [])
    .map(owner => {
      const number = Array.isArray(owner) ? owner[0] : owner
      return digitsOf(number)
    })
    .filter(Boolean)

  const targetIsOwner = globalOwners.includes(digitsOf(target))
  const isProtected = PROTETTI.includes(digitsOf(target))

  if (target === botJid) {
    return m.reply('🤖 Non posso rimuovere Vantax dal gruppo.')
  }

  if (isProtected || targetIsOwner) {
    return m.reply('🛡️ Questo membro è protetto e non può essere rimosso con questo comando.')
  }

  let groupInfo
  try {
    groupInfo = await conn.groupMetadata(m.chat)
  } catch (error) {
    console.error('[Vantax kick] Errore recupero metadati:', error)
    return m.reply('❌ Non riesco a recuperare le informazioni del gruppo.')
  }

  const groupOwner = cleanJid(groupInfo.owner || groupInfo.subjectOwner)
  if (groupOwner && target === groupOwner) {
    return m.reply('👑 Non posso rimuovere il creatore del gruppo.')
  }

  const targetParticipant = participantList.find(participant =>
    cleanJid(participant.id || participant.jid) === target
  )

  if (targetParticipant?.admin && !isOwner) {
    return m.reply('⚠️ Non posso rimuovere un amministratore. Un owner deve prima revocargli i privilegi.')
  }

  try {
    await conn.groupParticipantsUpdate(m.chat, [target], 'remove')

    const caption = `@${target.split('@')[0]} è stato rimosso dal gruppo.`

    if (fs.existsSync(GIF_PATH)) {
      await conn.sendMessage(m.chat, {
        video: fs.readFileSync(GIF_PATH),
        gifPlayback: true,
        caption,
        mentions: [target]
      }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, {
        text: caption,
        mentions: [target]
      }, { quoted: m })
    }
  } catch (error) {
    console.error('[Vantax kick] Errore rimozione utente:', error)
    await m.reply(global.errore || '❌ Non è stato possibile rimuovere l’utente. Verifica i permessi del bot.')
  }
}

handler.help = ['kick @utente']
handler.tags = ['group']
handler.command = /^(kick|paki|ban|abdul)$/i
handler.group = true
handler.mods = true
handler.admin = true
handler.botAdmin = true

export default handler