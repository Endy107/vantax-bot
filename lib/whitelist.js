// Vantax lib: whitelist
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(currentDir, '../data')

const FILES = {
  antinuke: path.join(dataDir, 'whitelist-antinuke.json'),
  antibot: path.join(dataDir, 'whitelist-antibot.json')
}

const onlyDigits = value =>
  String(value ?? '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D+/g, '')

function sameJid(first, second) {
  const left = String(first ?? '').trim()
  const right = String(second ?? '').trim()

  if (!left || !right) return false
  if (left === right) return true

  const leftDigits = onlyDigits(left)
  return Boolean(leftDigits) && leftDigits === onlyDigits(right)
}

function cleanList(list) {
  if (!Array.isArray(list)) return []

  const result = []
  for (const value of list) {
    const jid = typeof value === 'string' ? value.trim() : ''
    if (!jid || result.some(existing => sameJid(existing, jid))) continue
    result.push(jid)
  }

  return result
}

function emptyStore() {
  return { global: [], chats: {} }
}

function normalizeStore(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyStore()
  }

  const store = emptyStore()
  store.global = cleanList(raw.global)

  if (raw.chats && typeof raw.chats === 'object' && !Array.isArray(raw.chats)) {
    for (const [chatId, entries] of Object.entries(raw.chats)) {
      const list = cleanList(entries)
      if (list.length) store.chats[chatId] = list
    }
  }

  return store
}

function getKind(kind = 'antinuke') {
  return Object.hasOwn(FILES, kind) ? kind : 'antinuke'
}

export function whitelistFile(kind = 'antinuke') {
  return FILES[getKind(kind)]
}

function loadStore(kind = 'antinuke') {
  const file = whitelistFile(kind)

  if (!fs.existsSync(file)) return emptyStore()

  try {
    return normalizeStore(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    console.error(`[Vantax whitelist] Lettura fallita (${path.basename(file)}):`, error)
    throw new Error(`Impossibile leggere la whitelist ${path.basename(file)}.`, {
      cause: error
    })
  }
}

export function saveStore(kind = 'antinuke', store) {
  const file = whitelistFile(kind)
  const json = JSON.stringify(normalizeStore(store), null, 2)
  const tempFile = `${file}.${process.pid}.tmp`

  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(tempFile, json, 'utf8')
    fs.renameSync(tempFile, file)
    return true
  } catch (error) {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile)
    } catch (cleanupError) {
      console.error('[Vantax whitelist] Pulizia file temporaneo fallita:', cleanupError)
    }

    console.error(`[Vantax whitelist] Scrittura fallita (${path.basename(file)}):`, error)
    return false
  }
}

function saveOrThrow(kind, store) {
  if (!saveStore(kind, store)) {
    throw new Error(`Impossibile salvare la whitelist ${getKind(kind)}.`)
  }
}

export function readWhitelist(kind = 'antinuke', chatId = '', globalScope = false) {
  const store = loadStore(kind)
  if (globalScope) return [...store.global]
  return [...(store.chats[chatId] || [])]
}

export function writeWhitelist(kind, chatId, list, globalScope = false) {
  if (!globalScope && !chatId) {
    throw new TypeError('chatId è necessario per una whitelist di gruppo.')
  }

  const store = loadStore(kind)
  const clean = cleanList(list)

  if (globalScope) {
    store.global = clean
  } else if (clean.length) {
    store.chats[chatId] = clean
  } else {
    delete store.chats[chatId]
  }

  saveOrThrow(kind, store)
  return [...clean]
}

export function isWhitelistedNumber(kind, chatId, numbers) {
  if (!numbers || typeof numbers.has !== 'function') return false

  const store = loadStore(kind)
  const lists = [store.global, store.chats[chatId] || []]

  return lists.some(list =>
    list.some(entry => {
      const digits = onlyDigits(entry)
      return Boolean(digits) && numbers.has(digits)
    })
  )
}

export function isWhitelistedJid(kind, chatId, jid) {
  const digits = onlyDigits(jid)
  if (!digits) return false

  return isWhitelistedNumber(kind, chatId, new Set([digits]))
}

export function addWhitelistEntry(kind, chatId, jid, globalScope = false, max = 0) {
  const entry = String(jid ?? '').trim()
  if (!entry || (!globalScope && !chatId)) {
    return { added: false, reason: 'invalid' }
  }

  const store = loadStore(kind)
  const list = globalScope
    ? store.global
    : (store.chats[chatId] ||= [])

  if (list.some(existing => sameJid(existing, entry))) {
    return { added: false, reason: 'duplicate' }
  }

  if (max > 0 && list.length >= max) {
    return { added: false, reason: 'limit' }
  }

  list.push(entry)
  saveOrThrow(kind, store)

  return { added: true, reason: '', list: [...list] }
}

export function removeWhitelistEntry(kind, chatId, jid, globalScope = false) {
  const entry = String(jid ?? '').trim()
  if (!entry || (!globalScope && !chatId)) {
    return { removed: false, reason: 'invalid' }
  }

  const store = loadStore(kind)
  const list = globalScope
    ? store.global
    : (store.chats[chatId] || [])

  const index = list.findIndex(existing => sameJid(existing, entry))
  if (index === -1) return { removed: false, reason: 'absent' }

  list.splice(index, 1)
  if (!globalScope && !list.length) delete store.chats[chatId]

  saveOrThrow(kind, store)
  return { removed: true, reason: '', list: [...list] }
}

export function clearWhitelist(kind, chatId, globalScope = false) {
  if (!globalScope && !chatId) {
    throw new TypeError('chatId è necessario per svuotare la whitelist di gruppo.')
  }

  const store = loadStore(kind)
  const list = globalScope ? store.global : (store.chats[chatId] || [])
  const cleared = list.length

  if (!cleared) return { cleared: 0 }

  if (globalScope) store.global = []
  else delete store.chats[chatId]

  saveOrThrow(kind, store)
  return { cleared }
}

export default {
  whitelistFile,
  readWhitelist,
  writeWhitelist,
  saveStore,
  isWhitelistedNumber,
  isWhitelistedJid,
  addWhitelistEntry,
  removeWhitelistEntry,
  clearWhitelist
}