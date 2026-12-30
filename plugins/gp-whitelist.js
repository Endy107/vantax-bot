// plugin by endy
const ADD_WORDS = new Set(['add', 'aggiungi', 'inserisci'])
const REMOVE_WORDS = new Set(['remove', 'del', 'delete', 'rimuovi', 'togli'])

const cleanJid = jid => String(jid || '').replace(/:\d+@/, '@')
const digitsOf = jid => String(jid || '')
  .split('@')[0]
  .split(':')[0]
  .replace(/\D/g, '')

const tag = jid => `@${String(jid).split('@')[0]}`

async function getParticipants(conn, chatId) {
  const metadata = await conn.groupMetadata(chatId)
  return metadata.participants || []
}

function aliasesOf(participant) {
  return [
    participant.id,
    participant.jid,
    participant.lid,
    participant.phoneNumber
  ].filter(Boolean).map(cleanJid)
}

function preferredJid(participant) {
  return cleanJid(
    participant.phoneNumber ||
    participant.jid ||
    participant.id
  )
}

function resolveTarget(input, participants) {
  const value = String(input || '').trim()
  if (!value) return null

  const digits = digitsOf(value)
  const jid = value.includes('@')
    ? cleanJid(value)
    : digits.length >= 5
      ? `${digits}@s.whatsapp.net`
      : null

  if (!jid) return null

  const participant = participants.find(item =>
    aliasesOf(item).includes(jid) ||
    (digits && aliasesOf(item).some(alias => digitsOf(alias) === digits))
  )

  return participant ? preferredJid(participant) : jid
}

function extractTargets(m, args, participants) {
  let inputs = []

  if (m.mentionedJid?.length) {
    inputs = m.mentionedJid
  } else if (m.quoted?.sender) {
    inputs = [m.quoted.sender]
  } else {
    inputs = args
  }

  return [...new Set(
    inputs
      .map(input => resolveTarget(input, participants))
      .filter(Boolean)
  )]
}

function sameUser(first, second) {
  const a = cleanJid(first)
  const b = cleanJid(second)

  if (a === b) return true

  const aDigits = digitsOf(a)
  const bDigits = digitsOf(b)

  return Boolean(aDigits && bDigits && aDigits === bDigits)
}

const handler = async (m, { conn, command, usedPrefix, args }) => {
  if (!m.isGroup) return m.reply('Questo comando funziona solo nei gruppi.')

  let participants
  try {
    participants = await getParticipants(conn, m.chat)
  } catch (error) {
    console.error('[Vantax whitelist] Errore recupero membri:', error)
    return m.reply('❌ Non riesco a recuperare i membri del gruppo.')
  }

  const chat = global.db.data.chats[m.chat] ||= {}
  const list = Array.isArray(chat.whitelist) ? chat.whitelist : []
  const cmd = String(command || '').toLowerCase()
  const tokens = (args || []).map(String)

  let action = null
  let rest = tokens

  if (cmd === 'addwhitelist') {
    action = 'add'
  } else if (cmd === 'delwhitelist') {
    action = 'remove'
  } else {
    const first = (tokens[0] || '').toLowerCase()
    if (ADD_WORDS.has(first)) {
      action = 'add'
      rest = tokens.slice(1)
    } else if (REMOVE_WORDS.has(first)) {
      action = 'remove'
      rest = tokens.slice(1)
    }
  }

  const keyword = (rest[0] || '').toLowerCase()
  const hasTarget = rest.length || m.quoted || m.mentionedJid?.length

  if (action === 'add' && keyword === 'alladmins') {
    const admins = participants
      .filter(participant => participant.admin)
      .map(preferredJid)

    const added = admins.filter(jid =>
      !list.some(existing => sameUser(existing, jid))
    )

    if (!added.length) return m.reply('✨ Gli admin sono già tutti nella whitelist.')

    chat.whitelist = [...list, ...added]

    return conn.sendMessage(m.chat, {
      text: `✅ Admin aggiunti alla whitelist:\n${added.map(tag).join('\n')}`,
      mentions: added
    }, { quoted: m })
  }

  if (action === 'add' && !hasTarget) {
    const admins = participants.filter(participant => participant.admin)
    if (!admins.length) return m.reply('Non ho trovato admin nel gruppo.')

    const adminJids = admins.map(preferredJid)

    return conn.sendMessage(m.chat, {
      text: `Admin del gruppo:\n${adminJids.map(jid => `• ${tag(jid)}`).join('\n')}\n\nPer autorizzarli tutti: ${usedPrefix}addwhitelist alladmins`,
      mentions: adminJids
    }, { quoted: m })
  }

  if (action === 'add') {
    const targets = extractTargets(m, rest, participants)
    if (!targets.length) return m.reply('⚠️ Indica un utente valido, taggalo o rispondi a un suo messaggio.')

    const added = targets.filter(jid =>
      !list.some(existing => sameUser(existing, jid))
    )

    if (!added.length) return m.reply('✨ Gli utenti indicati sono già nella whitelist.')

    chat.whitelist = [...list, ...added]

    return conn.sendMessage(m.chat, {
      text: `✅ Aggiunti alla whitelist antinuke:\n${added.map(tag).join('\n')}`,
      mentions: added
    }, { quoted: m })
  }

  if (action === 'remove' && keyword === 'all') {
    if (!list.length) return m.reply('La whitelist è già vuota.')

    chat.whitelist = []
    return m.reply('🗑️ Whitelist antinuke svuotata.')
  }

  if (action === 'remove' && !hasTarget) {
    if (!list.length) return m.reply('La whitelist è vuota.')

    return conn.sendMessage(m.chat, {
      text: `Utenti autorizzati:\n${list.map(jid => `• ${tag(jid)}`).join('\n')}\n\nPer svuotarla: ${usedPrefix}delwhitelist all`,
      mentions: list
    }, { quoted: m })
  }

  if (action === 'remove') {
    const targets = extractTargets(m, rest, participants)
    if (!targets.length) return m.reply('⚠️ Indica un utente valido, taggalo o rispondi a un suo messaggio.')

    const removed = list.filter(jid =>
      targets.some(target => sameUser(jid, target))
    )

    if (!removed.length) return m.reply('Quell’utente non è nella whitelist.')

    chat.whitelist = list.filter(jid =>
      !targets.some(target => sameUser(jid, target))
    )

    return conn.sendMessage(m.chat, {
      text: `🗑️ Rimossi dalla whitelist:\n${removed.map(tag).join('\n')}`,
      mentions: removed
    }, { quoted: m })
  }

  return conn.sendMessage(m.chat, {
    text: `📑 *Whitelist antinuke*\n\n${list.length
      ? list.map(jid => `• ${tag(jid)}`).join('\n')
      : 'Nessun utente autorizzato.'}\n\nComandi:\n• ${usedPrefix}whitelist add @utente\n• ${usedPrefix}whitelist remove @utente\n• ${usedPrefix}addwhitelist alladmins\n• ${usedPrefix}delwhitelist all`,
    mentions: list
  }, { quoted: m })
}

handler.help = ['whitelist', 'addwhitelist', 'delwhitelist']
handler.tags = ['owner', 'group']
handler.command = /^(addwhitelist|delwhitelist|whitelist)$/i
handler.owner = true
handler.group = true

export default handler