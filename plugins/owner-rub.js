// plugin by endy
const handler = async (m, { conn, participants, isBotAdmin, isOwner }) => {
  if (!m.isGroup || !isOwner) return
  if (!isBotAdmin) return m.reply('❌ Vantax deve essere amministratore del gruppo.')

  const target = m.mentionedJid?.[0] || m.quoted?.sender
  if (!target) {
    return m.reply('Tagga o rispondi al messaggio dell’amministratore da rimuovere.\nEsempio: .demote @utente')
  }

  const normalizeJid = jid => jid?.replace(/:\d+(?=@)/, '')
  const targetJid = normalizeJid(target)
  const participant = participants?.find(
    item => normalizeJid(item.jid || item.id) === targetJid
  )

  if (!participant || !['admin', 'superadmin'].includes(participant.admin)) {
    return m.reply('❌ L’utente indicato non risulta amministratore del gruppo.')
  }

  const ownerJids = (global.owner || [])
    .map(owner => {
      const value = String(Array.isArray(owner) ? owner[0] : owner)
      return normalizeJid(value.includes('@') ? value : `${value}@s.whatsapp.net`)
    })

  const botJid = normalizeJid(conn.user?.jid || conn.user?.id)
  if (
    targetJid === botJid ||
    ownerJids.includes(targetJid) ||
    participant.admin === 'superadmin'
  ) {
    return m.reply('⛔ Non posso rimuovere i permessi a un proprietario, al bot o al creatore del gruppo.')
  }

  try {
    await conn.groupParticipantsUpdate(m.chat, [targetJid], 'demote')
    await conn.sendMessage(m.chat, {
      text: `✅ Permessi amministratore rimossi a @${targetJid.split('@')[0]}.`,
      mentions: [targetJid]
    }, { quoted: m })
  } catch (error) {
    console.error('[Vantax] Errore durante la rimozione dei permessi admin:', error)
    await m.reply('❌ Non è stato possibile rimuovere i permessi. Controlla i permessi del bot e riprova.')
  }
}

handler.help = ['infection @utente']
handler.tags = ['owner']
handler.command = /^infection$/i
handler.group = true
handler.rowner = true

export default handler