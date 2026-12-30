// plugin by endy
const normalizeJid = jid => {
  if (!jid) return null
  const value = String(jid).replace(/:\d+@/, '@')
  if (value.includes('@')) return value
  const number = value.replace(/\D/g, '')
  return number.length >= 5 ? `${number}@s.whatsapp.net` : null
}

const resolveTarget = (m, text = '') => {
  if (m.mentionedJid?.length) return normalizeJid(m.mentionedJid[0])
  if (m.quoted?.sender) return normalizeJid(m.quoted.sender)
  if (text.trim()) return normalizeJid(text.trim())
  return null
}

const handler = async (m, { conn, text, command, isOwner, isAdmin }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')

  if (!isOwner && !isAdmin) {
    return m.reply('❌ Solo owner e admin possono gestire i moderatori.')
  }

  if (!global.db?.data) global.db.data = {}
  global.db.data.chats ||= {}
  const chat = global.db.data.chats[m.chat] ||= {}
  chat.moderatori ||= []

  const cmd = String(command || '').toLowerCase()

  if (cmd === 'mods' || cmd === 'moderatori' || cmd === 'listanera') {
    if (!chat.moderatori.length) {
      return m.reply('📋 Nessun moderatore registrato in questo gruppo.')
    }

    const textList = [
      '╭━━━━━━━━━━━━━━━━━━━━━━╮',
      '│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐌𝐎