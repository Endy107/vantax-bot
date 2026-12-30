// plugin by endy
import {
  ROLES,
  resolveRole,
  canUse,
  roleLabel,
  resolveTarget,
  logModAction,
  getWarnEntry,
  getWarnConfig,
  formatWarnDate
} from '../lib/moderation.js'

const handler = async (m, { conn, text, isOwner, isROwner, isAdmin, isMods }) => {
  const role = resolveRole({ isOwner, isROwner, isAdmin, isMods })

  if (!canUse(role, ROLES.MOD)) {
    return m.reply('⛔ Comando riservato a moderatori, admin e owner.')
  }

  const target = resolveTarget(m, text || '')
  if (!target) {
    return m.reply('⚠️ Menziona l’utente o rispondi a un suo messaggio.')
  }

  const config = getWarnConfig(m.chat)
  const entry = getWarnEntry(m.chat, target)
  const warnCount = Number(entry?.count) || 0

  logModAction({
    role,
    actor: m.sender,
    action: 'warninfo',
    target,
    extra: `${warnCount}/${config.max}`
  })

  if (!entry || !warnCount) {
    return conn.sendMessage(m.chat, {
      text: `✅ @${target.split('@')[0]} non ha warn attivi in questo gruppo.\n📊 Warn: 0/${config.max}`,
      mentions: [target]
    }, { quoted: m })
  }

  const warns = entry.list || []
  const lines = warns.map((warn, index) => {
    const author = warn.by ? `@${warn.by.split('@')[0]}` : 'Sistema'
    const roleLabelText = warn.byRole
      ? ` [${String(warn.byRole).toUpperCase()}]`
      : ''

    return `${index + 1}. 🆔 *${warn.id || 'N/D'}* — ${formatWarnDate(warn.at)}
   👮 ${author}${roleLabelText}
   📝 ${String(warn.reason || 'Motivo non specificato').slice(0, 120)}`
  }).join('\n\n')

  const mentions = [
    target,
    ...warns.map(warn => warn.by).filter(Boolean)
  ]

  return conn.sendMessage(m.chat, {
    text:
      `╭━━━━━━━━━━━━━━━━━━━━━━╮\n` +
      `│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐖𝐀𝐑𝐍 𝐈𝐍𝐅𝐎      │\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━╯\n\n` +
      `👤 Utente: @${target.split('@')[0]}\n` +
      `📊 Warn attivi: *${warnCount}/${config.max}*\n` +
      `📚 Totale storico: *${Number(entry.total) || warnCount}*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${lines || 'Nessun dettaglio disponibile.'}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `Per revocare: *.unwarn @utente <ID>*\n` +
      `Revoca totale (admin/owner): *.unwarn @utente all*\n` +
      `Richiesto da ${roleLabel(role)}`,
    mentions
  }, { quoted: m })
}

handler.help = ['warninfo @utente']
handler.tags = ['admin']
handler.command = /^(warninfo|infowarn|mywarn|warnsinfo)$/i
handler.group = true
handler.mods = true

export default handler