// Plugin by endy
let handler = async (m, { conn, participants, isBotAdmin }) => {
  if (!m.isGroup) return
  if (!isBotAdmin) return

  const ownerList = Array.isArray(global.owner) ? global.owner : []
  const ownerJids = ownerList.map(o => {
    const raw = Array.isArray(o) ? o[0] : o
    const clean = String(raw || '').replace(/[^0-9]/g, '')
    return clean ? `${clean}@s.whatsapp.net` : ''
  }).filter(Boolean)

  const botJid = (conn.decodeJid ? conn.decodeJid(conn.user.jid) : conn.user.id.split(':')[0] + '@s.whatsapp.net')

  const admins = (participants || []).filter(
    p => p.admin === 'admin' || p.admin === 'superadmin'
  )

  const toDemote = admins
    .map(p => p.jid)
    .filter(jid =>
      jid &&
      jid !== botJid &&
      !ownerJids.includes(jid)
    )

  if (!toDemote.length) return

  try {
    await conn.groupParticipantsUpdate(m.chat, toDemote, 'demote')

    await m.reply(
      '*GRUPPO RUBATO BY VANTAX BOT*'
    )
  } catch (e) {
    console.error('[VANTAX] Errore nel comando domina:', e)
  }
}

handler.help = ['domina']
handler.tags = ['group']
handler.command = /^(napolicore|vantaxdomina)$/i
handler.group = true
handler.owner = true

export default handler
