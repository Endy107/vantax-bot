// plugin by endy
import {
  ROLES,
  resolveRole,
  canUse,
  roleLabel,
  resolveTarget,
  isTargetProtected,
  recordAction,
  logModAction,
  checkUnwarnCooldown,
  markUnwarn,
  checkWarnCooldown,
  getWarnConfig,
  getWarnEntry,
  addWarn,
  removeWarn,
  resetWarns,
  applyMute,
  formatDuration,
  formatWarnDate,
  flushDbNow,
  isOwnerJid
} from '../lib/moderation.js'

const handler = async (
  m,
  { conn, command, text, isOwner, isROwner, isAdmin, isMods, participants }
) => {
  const role = resolveRole({ isOwner, isROwner, isAdmin, isMods })

  if (!canUse(role, ROLES.MOD)) {
    return m.reply('⛔ Comando riservato a moderatori, admin e owner.')
  }

  const target = resolveTarget(m, text || '')
  if (!target) {
    return m.reply('⚠️ Menziona l’utente o rispondi a un suo messaggio.')
  }

  const targetTag = `@${target.split('@')[0]}`
  const executorTag = `@${m.sender.split('@')[0]}`

  const protection = isTargetProtected({
    target,
    actorRole: role,
    participants,
    conn,
    chat: m.chat
  })

  if (protection.protected) {
    return m.reply(
      `⛔ Sanzione non applicabile: ${protection.reason} (${roleLabel(protection.targetRole)}).`
    )
  }

  const reason = String(text || '')
    .replace(/@\d+/g, '')
    .replace(/^\d+/, '')
    .trim()

  const config = getWarnConfig(m.chat)
  const cmd = String(command || '').toLowerCase()

  if (cmd === 'warn') {
    if (isOwnerJid(target)) {
      return m.reply('⛔ Non puoi assegnare un warn a un owner.')
    }

    if (reason.length < 3) {
      return m.reply('ℹ️ Indica una motivazione di almeno 3 caratteri.')
    }

    const currentEntry = getWarnEntry(m.chat, target)
    const currentCount = Number(currentEntry?.count) || 0
    const nextWarn = currentCount + 1

    if (role === ROLES.MOD && nextWarn > config.modMax) {
      logModAction({
        role,
        actor: m.sender,
        action: 'warn bloccato',
        target,
        extra: `limite moderatori ${config.modMax}/${config.max}`
      })

      return conn.sendMessage(m.chat, {
        text:
          `⚠️ *Limite moderatori raggiunto*\n` +
          `👤 Utente: ${targetTag}\n` +
          `📊 Warn attuali: ${currentCount}/${config.max}\n` +
          `⛔ Il prossimo warn richiede un admin o un owner.`,
        mentions: [target]
      }, { quoted: m })
    }

    const cooldown = checkWarnCooldown(m.chat, m.sender, role)
    if (!cooldown.ok) {
      logModAction({
        role,
        actor: m.sender,
        action: 'warn bloccato',
        target,
        extra: cooldown.reason
      })

      return conn.sendMessage(m.chat, {
        text: `${cooldown.message}\n👤 Utente: ${targetTag}`,
        mentions: [target]
      }, { quoted: m })
    }

    const result = addWarn({
      chat: m.chat,
      target,
      reason,
      actor: m.sender,
      role
    })

    if (!result) return m.reply('❌ Non è stato possibile registrare il warn.')

    recordAction({
      chat: m.chat,
      actor: m.sender,
      action: 'warn',
      target,
      role,
      detail: reason
    })

    logModAction({
      role,
      actor: m.sender,
      action: 'warn',
      target,
      extra: `${result.count}/${config.max} id:${result.item.id}`
    })

    if (result.escalate) {
      resetWarns({ chat: m.chat, target })
      await flushDbNow()

      let removed = false
      let removeError

      try {
        await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
        removed = true
      } catch (error) {
        removeError = error
        console.error('[Vantax warn] Espulsione automatica fallita:', error)
      }

      return conn.sendMessage(m.chat, {
        text:
          `${removed ? '🚫 *LIMITE WARN RAGGIUNTO*' : '⚠️ *LIMITE WARN RAGGIUNTO*'}\n` +
          `👤 Utente: ${targetTag}\n` +
          `📊 Warn raggiunti: ${config.max}/${config.max}\n` +
          `📝 Ultimo motivo: ${reason}\n` +
          `⚙️ Esito: ${removed ? 'utente rimosso dal gruppo' : 'espulsione non riuscita; controlla i permessi del bot'}` +
          (removeError ? `\nDettaglio: ${removeError.message || 'errore WhatsApp'}` : ''),
        mentions: [target]
      }, { quoted: m })
    }

    let muteNote = ''
    if (result.mute) {
      try {
        const mute = applyMute({
          chat: m.chat,
          target,
          actor: m.sender,
          role,
          durationMs: config.muteMs
        })

        recordAction({
          chat: m.chat,
          actor: m.sender,
          action: 'mute',
          target,
          role,
          detail: `automatico al warn ${config.muteAt}`
        })

        muteNote = `\n🔇 Mute automatico registrato: ${formatDuration(mute.ms)}.`
      } catch (error) {
        console.error('[Vantax warn] Mute automatico fallito:', error)
        muteNote = '\n⚠️ Non è stato possibile registrare il mute automatico.'
      }
    }

    const warnLimit = role === ROLES.MOD
      ? `${result.count}/${config.mod config.max - 1
      ? '\n⛔ Al prossimo ${roleLabel(role)}\n` +
        `📊 Warn: ${warnLimit}\n` +
        `🆔 ID: ${result.item.id} • ${formatWarnDate(result.item.at)}\n` +
        `📝 Motivo: ${reason}${muteNote}${riskNote}`,
      mentions: [target, m.sender]
    }, { quoted: m })
  }

  if (cmd === 'unwarn') {
    const entry = getWarnEntry(m.chat, target)
    if (!entry || !(Number(entry.count) || 0)) {
      return m.reply('ℹ️ L’utente non ha warn attivi.')
    }

    const arg = reason.trim()
    const removeAll = arg.toLowerCase() === 'all' || arg === '*'

    if (removeAll && role !== ROLES.ADMIN && role !== ROLES.OWNER) {
      return m.reply('⛔ Solo admin e owner possono usare `.unwarn @utente all`.')
    }

    const cooldown = checkUnwarnCooldown(m.chat, m.sender, role)
    if (!cooldown.ok) {
      logModAction({
        role,
        actor: m.sender,
        action: 'unwarn bloccato',
        target,
        extra: 'cooldown attivo'
      })

      return conn.sendMessage(m.chat, {
        text: `${cooldown.message}\n👤 Utente: ${targetTag}`,
        mentions: [target]
      }, { quoted: m })
    }

    if (removeAll) {
     ,
        action: 'unwarn',
        target,
        role,
        detail: `reset totale (${result.removed})`
      })

      logModAction({
        role,
        actor: m.sender,
        action: 'unwarn',
        target,
        extra: `rimossi ${result.removed}`
      })

      await flushDbNow()

      return conn.sendMessage(m.chat, {
        text:
          `✅ *WARN REVOCATI*\n` +
          `👤 Utente: ${targetTag}\n` +
          `👮 Eseguito da: ${executorTag} ${roleLabel(role)}\n` +
          `📊 Warn rimossi: ${result.removed} • Rimasti: 0/${config.max}`,
        mentions: [target, m.sender]
      }, { quoted: m })
    }

    const result = removeWarn({
      chat: m.chat,
      target,
      id: arg || null
    })

    if (!result.ok) {
      const validIds = (entry.list || [])
        .map(warn => `• ${warn.id} — ${String(warn.reason || '').slice(0, 40)}`)
        .join('\n')

      return conn.sendMessage(m.chat, {
        text:
          `❌ ID warn non trovato.\n` +
          `ID disponibili:\n${validIds || 'Nessuno'}\n\n` +
          `Uso: .unwarn @utente <ID> oppure .unwarn @utente per rimuovere l’ultimo.`,
        mentions: [target]
      }, { quoted: m })
    }

    markUnwarn(m.chat, m.sender)
    recordAction({
      chat: m.chat,
      actor: m.sender,
      action: 'unwarn',
      target,
      role,
      detail: `revocato ${result.removed?.id || ''} ${result.removed?.reason || ''}`.trim()
    })

    logModAction({
      role,
      actor: m.sender,
      action: 'unwarn',
      target,
      extra: `${result.count}/${config.max}`
    })

    return conn.sendMessage(m.chat, {
      text:
        `✅ *WARN REVOCATO*\n` +
        `👤 Utente: ${targetTag}\n` +
        `👮 Eseguito da: ${executorTag} ${roleLabel(role)}\n` +
        `🆔 Rimosso: ${result.removed?.id || 'ultimo'}\n` +
        `📝 Motivo: ${String(result.removed?.reason || '').slice(0, 80)}\n` +
        `📊 Warn rimanenti: ${result.count}/${config.max}`,
      mentions: [target, m.sender]
    }, { quoted: m })
  }

  if (cmd === 'resetwarn' || cmd === 'clearwarn') {
    if (role !== ROLES.ADMIN && role !== ROLES.OWNER) {
      return m.reply('⛔ Solo admin e owner possono azzerare tutti i warn.')
    }

    const entry = getWarnEntry(m.chat, target)
    if (!entry || !(Number(entry.count) || 0)) {
      return m.reply('ℹ️ L’utente non ha warn attivi.')
    }

    const result = resetWarns({ chat: m.chat, target })

    recordAction({
      chat: m.chat,
      actor: m.sender,
      action: 'unwarn',
      target,
      role,
      detail: `resetwarn (${result.removed})`
    })

    logModAction({
      role,
      actor: m.sender,
      action: 'resetwarn',
      target,
      extra: `rimossi ${result.removed}`
    })

    await flushDbNow()

    return conn.sendMessage(m.chat, {
      text:
        `🧹 *WARN AZZERATI*\n` +
        `👤 Utente: ${targetTag}\n` +
        `👮 Eseguito da: ${executorTag} ${roleLabel(role)}\n` +
        `📊 Sanzioni rimosse: ${result.removed}`,
      mentions: [target, m.sender]
    }, { quoted: m })
  }
}

handler.help = [
  'warn @utente <motivo>',
  'unwarn @utente [ID|all]',
  'resetwarn @utente'
]
handler.tags = ['admin']
handler.command = /^(warn|unwarn|resetwarn|clearwarn)$/i
handler.group = true
handler.mods = true
handler.botAdmin = true

export default handler