// plugin by endy
const ACTIONS = {
  accetta: 'approve',
  approva: 'approve',
  approve: 'approve',
  accept: 'approve',
  rifiuta: 'reject',
  rifiuto: 'reject',
  reject: 'reject',
  refuse: 'reject'
}

function normalizeRequestJid(request, conn) {
  let jid = request?.user ||
    request?.requester ||
    request?.id ||
    request?.jid ||
    request?.participant ||
    request?.lid ||
    ''

  if (!jid) return ''

  if (conn?.decodeJid) {
    try {
      jid = conn.decodeJid(jid)
    } catch {}
  }

  return String(jid)
}

async function getDisplayName(conn, jid) {
  if (!jid) return 'Utente sconosciuto'

  try {
    const name = await Promise.resolve(conn.getName?.(jid))
    if (typeof name === 'string' && name.trim()) return name.trim()
  } catch {}

  return jid.split('@')[0]
}

const handler = async (m, { conn, isAdmin, isOwner, isBotAdmin }) => {
  if (!m.isGroup) {
    return m