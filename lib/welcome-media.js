// Vantax library: welcome-media
import fetch from 'node-fetch'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_TIMEOUT_MS = 10_000

let queue = Promise.resolve()

export function enqueue(task) {
  if (typeof task !== 'function') {
    throw new TypeError('enqueue richiede una funzione.')
  }

  queue = queue
    .then(() => task())
    .catch(error => {
      console.error('[Vantax welcome-media] Errore nella coda:', error)
    })

  return queue
}

export async function downloadImage(url) {
  if (!url) return null

  let imageUrl
  try {
    imageUrl = new URL(url)
  } catch {
    console.warn('[Vantax welcome-media] URL immagine non valido.')
    return null
  }

  if (imageUrl.protocol !== 'https:' || imageUrl.username || imageUrl.password) {
    console.warn('[Vantax welcome-media] URL immagine rifiutato.')
    return null
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS)

  try {
    const response = await fetch(imageUrl, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: { Accept: 'image/jpeg, image/png, image/webp' }
    })

    if (!response.ok) {
      throw new Error(`Risposta HTTP ${response.status}`)
    }

    const contentType = response.headers.get('content-type') || ''
    if (!/^image\/(jpeg|png|webp)$/i.test(contentType)) {
      throw new Error('Formato immagine non supportato.')
    }

    const contentLength = Number(response.headers.get('content-length'))
    if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
      throw new Error('Immagine oltre il limite di 5 MB.')
    }

    const chunks = []
    let size = 0

    for await (const chunk of response.body) {
      size += chunk.length

      if (size > MAX_IMAGE_BYTES) {
        response.body.destroy()
        throw new Error('Immagine oltre il limite di 5 MB.')
      }

      chunks.push(chunk)
    }

    return Buffer.concat(chunks)
  } catch (error) {
    console.warn('[Vantax welcome-media] Download immagine non riuscito:', error.message)
    return null
  } finally {
    clearTimeout(timeout)
  }
}

export async function deliver(conn, m, options = {}) {
  const { mode, user, caption, groupBuf, ppBuf } = options

  if (!m?.chat || !user) {
    throw new TypeError('deliver richiede il messaggio e il JID del partecipante.')
  }

  if (mode !== 'welcome' && mode !== 'bye') {
    throw new TypeError('Modalità non valida: usare "welcome" o "bye".')
  }

  const media = isImageBuffer(ppBuf)
    ? ppBuf
    : isImageBuffer(groupBuf)
      ? groupBuf
      : null

  const text = caption || (
    mode === 'welcome'
      ? `Benvenuto/a @${user.split('@')[0]} nel gruppo!`
      : `@${user.split('@')[0]} ha lasciato il gruppo.`
  )

  const payload = media
    ? { image: media, caption: text, mentions: [user] }
    : { text, mentions: [user] }

  return conn.sendMessage(m.chat, payload)
}

function isImageBuffer(value) {
  return Buffer.isBuffer(value) || value instanceof Uint8Array
}