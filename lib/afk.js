// Vantax AFK state helper
const KEY = 'afkUsers'
const memoryFallback = {}

const digitsOf = jid =>
  String(jid ?? '').split('@')[0].split(':')[0].replace(/\D+/g, '')

function getState() {
  const data = global.db?.data
  if (!data) return memoryFallback

  if (!data[KEY] || typeof data[KEY] !== 'object' || Array.isArray(data[KEY])) {
    data[KEY] = {}
  }

  return data[KEY]
}

function markChanged() {
  global.markDbDirty?.()
}

export const getAfkEntry = jid => {
  const entries = getState()
  const direct = entries[jid]
  if (direct) return direct

  const number = digitsOf(jid)
  if (!number) return undefined

  return Object.entries(entries).find(
    ([key, entry]) => entry && typeof entry === 'object' && digitsOf(key) === number
  )?.[1]
}

export const isAfk = (jid, chat = '') => {
  const entry = getAfkEntry(jid)
  if (!entry) return false
  if (entry.scope === 'all') return true
  return Boolean(chat) && entry.chat === chat
}

export const isParticipantAfk = (participant, chat = '') => {
  if (!participant) return false

  const ids = [
    participant.id,
    participant.jid,
    participant.lid,
    participant.phoneNumber,
    participant.participant
  ].filter(Boolean)

  return ids.some(id => isAfk(id, chat))
}

export const withoutAfk = (jids = [], chat = '', skipped = { count: 0 }) => {
  const result = []

  for (const jid of jids) {
    if (isAfk(jid, chat)) skipped.count++
    else result.push(jid)
  }

  return result
}

export const afkReason = jid => getAfkEntry(jid)?.reason || ''

export const setAfk = (jid, entry) => {
  if (!jid || !entry || typeof entry !== 'object') {
    throw new TypeError('setAfk richiede un JID e un oggetto AFK valido.')
  }

  getState()[jid] = entry
  markChanged()
  return entry
}

export const clearAfk = jid => {
  const entries = getState()
  const hadEntry = Object.hasOwn(entries, jid)

  if (hadEntry) {
    delete entries[jid]
    markChanged()
  }

  return hadEntry
}

export const afkUsers = () =>
  Object.fromEntries(
    Object.entries(getState()).filter(([, entry]) =>
      entry && typeof entry === 'object'
    )
  )

export const flushAfk = async () => {
  if (typeof global.db?.write === 'function') {
    await global.db.write()
  }
}

export default {
  getAfkEntry,
  isAfk,
  isParticipantAfk,
  withoutAfk,
  afkReason,
  setAfk,
  clearAfk,
  afkUsers,
  flushAfk
}