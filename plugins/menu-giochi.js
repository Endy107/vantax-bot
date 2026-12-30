// Plugin by Endy 
import fetch from 'node-fetch'

const DEFAULT_AVATAR = 'https://ibb.co/SXCvfn17/default-avatar.png'
const DEFAULT_THUMB = 'https://ibb.co/SXCvfn17/menu-giochi.jpg'

async function fetchBufferSafe(url, fallbackUrl) {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.buffer()
  } catch {
    if (!fallbackUrl) return Buffer.alloc(0)
    try {
      const res = await fetch(fallbackUrl)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.buffer()
    } catch {
      return Buffer.alloc(0)
    }
  }
}

let handler = async (m, { conn, usedPrefix: prefix }) => {
  const chat = global.db.data.chats?.[m.chat] || {}

  const target =
    m.quoted?.sender ||
    m.mentionedJid?.[0] ||
    (m.fromMe ? conn.user.jid : m.sender)

  const profilePicUrl =
    (await conn.profilePictureUrl(target, 'image').catch(() => null)) ||
    DEFAULT_AVATAR

  const [profileBuffer, thumbBuffer] = await Promise.all([
    fetchBufferSafe(profilePicUrl, DEFAULT_AVATAR),
    fetchBufferSafe(DEFAULT_THUMB, null)
  ])

  const fakeLocation = {
    key: {
      participants: '0@s.whatsapp.net',
      fromMe: false,
      id: 'VTX_MENU_GIOCHI'
    },
    message: {
      locationMessage: {
        name: '🎮 MENU GIOCHI VANTAX',
        jpegThumbnail: thumbBuffer
      }
    },
    participant: '0@s.whatsapp.net'
  }

  const menuText = `
🎮 *MENU GIOCHI VANTAX*
Intrattenimento & Funzioni Community • Vantax Bot

♟️ *Giochi da Tavolo*
• ${prefix}startblast
• ${prefix}trivia
• ${prefix}indovina
• ${prefix}indovinamedio
• ${prefix}indovinadifficile
• ${prefix}toptrivia

🧩 *Funny*
• ${prefix}bandiera

🔞 *Hard Interattivi*
• ${prefix}lesbica
• ${prefix}frocio
• ${prefix}gay
• ${prefix}puttana
• ${prefix}porca
• ${prefix}porco
• ${prefix}alcolizzato
• ${prefix}figa
• ${prefix}pene
• ${prefix}ditalino
• ${prefix}sega
• ${prefix}lecca
• ${prefix}lecco
• ${prefix}tette
• ${prefix}obbligo
• ${prefix}verità

❤️ *Love*
• ${prefix}adotta
• ${prefix}famiglia
• ${prefix}sposa
• ${prefix}bacia
• ${prefix}abbraccia
• ${prefix}crush
• ${prefix}odio
• ${prefix}clan

🔧 *Strumenti & Utility*
• ${prefix}removebg
• ${prefix}calendario
• ${prefix}evento crea <AAAA-MM-GG> <HH:mm> <titolo>
• ${prefix}evento lista
• ${prefix}evento partecipo|forse|no <id>
• ${prefix}evento annulla <id>
• ${prefix}screen
• ${prefix}emojimix
• ${prefix}setig
• ${prefix}rimuoviig
• ${prefix}statsgiornaliere
• ${prefix}topbestemmie
• ${prefix}topricchi
• ${prefix}traduci
• ${prefix}nota
• ${prefix}scarica
• ${prefix}quiz
• ${prefix}quizpatente
• ${prefix}calcioquiz
• ${prefix}meteo
• ${prefix}notizie
• ${prefix}oroscopo
• ${prefix}urly
• ${prefix}spotify
• ${prefix}twitter
• ${prefix}reddit
• ${prefix}pinterest

🎲 *Random*
• ${prefix}identita
• ${prefix}telefono
• ${prefix}dox
• ${prefix}zizzania
• ${prefix}barzelletta
• ${prefix}saluta
• ${prefix}segreto
`.trim()

  return conn.sendMessage(m.chat, { text: menuText }, { quoted: fakeLocation })
}

handler.help = ['giochi']
handler.tags = ['menu']
handler.command = /^(giochi|vantaxgiochi)$/i

export default handler
