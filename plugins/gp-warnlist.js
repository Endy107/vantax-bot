// plugin by endy
import {
  ROLES,
  resolveRole,
  canUse,
  roleLabel,
  logModAction,
  listWarns,
  getWarnConfig
} from '../lib/moderation.js'

const quickReply = (displayText, id) => ({
  name: 'quick_reply',
  buttonParamsJson: JSON.stringify({ display_text: displayText, id })
})

const normalizeNumber = jid =>
  String(jid || '').split('@')[0].split(':')[0]

const handler = async (
  m,
  { conn, usedPrefix, isOwner, isROwner, isAdmin, isMods, participants }
) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')

  const prefix = usedPrefix || '.'
  const role = resolveRole({ isOwner, isROwner, isAdmin, isMods })

  if (!canUse(role, ROLES.MOD)) {
    return m.reply('⛔ Comando riservato a moderatori, admin e owner.')
  }

  logModAction({
    role,
    actor: m.sender,
    action: 'warnlist',
    extra: 'visualizzazione lista warn'
  })

  const config = getWarnConfig(m.chat)
  const allWarned = listWarns(m.chat)
  const participantNumbers = new Set(
    (Array.isArray(participants) ? participants : [])
      .flatMap(user => [user?.id, user?.jid, user?.lid, user?.phoneNumber])
      .filter(Boolean)
      .map(normalizeNumber)
  )

  const rows = participantNumbers.size
    ? allWarned.filter(entry => participantNumbers.has(normalizeNumber(entry.jid)))
    : allWarned

  const lines = [
    '╭━━━━━━━━━━━━━━━━━━━━━━╮',
    '│       𝐕𝐀𝐍𝐓𝐀𝐗 𝐖𝐀𝐑𝐍𝐋𝐈𝐒𝐓       │',
    '╰━━━━━━━━━━━━━━━━━━━━━━╯',
    '',
    `👥 Utenti con warn attivi: *${rows.length}*`,
    '━━━━━━━━━━━━━━━━━━━━━━'
  ]

  if (!rows.length) {
    lines.push(
      '✅ Nessun utente ha warn attivi.',
      `Per aggiungere un warn: *${prefix}warn @utente motivo*`,
      '━━━━━━━━━━━━━━━━━━━━━━',
      `Ruolo: ${roleLabel(role)}`
    )
  } else {
    for (const [index, entry] of rows.entries()) {
      const indicator = entry.count >= config.max - 1
        ? '🔴'
        : entry.count >= 3
          ? '🟠'
          : '🟡'

      lines.push(
        `${indicator} ${index + 1}. @${normalizeNumber(entry.jid)} — *${entry.count}/${config.max}*`
      )
    }

    lines.push(
      '━━━━━━━━━━━━━━━━━━━━━━',
      `Al ${config.max}° warn l’utente può essere espulso.`,
      `Dettagli: *${prefix}warninfo @utente*`,
      `Revoca: *${prefix}unwarn @utente [ID]*`,
      `Ruolo: ${roleLabel(role)}`
    )
  }

  const mentions = rows.map(entry => entry.jid)

  return conn.sendMessage(m.chat, {
    text: lines.join('\n'),
    mentions,
    footer: 'VANTAX BOT • Moderazione',
    interactiveButtons: [
      quickReply('⚠️ Warn', `${prefix}warn`),
      quickReply('📋 Dettagli warn', `${prefix}warninfo`)
    ]
  }, { quoted: m })
}

handler.help = ['warnlist']
handler.tags = ['admin']
handler.command = /^(warnlist|listawarn|warns)$/i
handler.group = true
handler.mods = true

export default handler