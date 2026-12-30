// Plugin by Endy
import fetch from 'node-fetch'

const DEFAULT_AVATAR = 'https://ibb.co/SXCvfn17/default-avatar.png'
const DEFAULT_THUMB = 'https://ibb.co/SXCvfn17/menu-owner.jpg'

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
      id: 'VTX_MENU_OWNER'
    },
    message: {
      locationMessage: {
        name: '🔐 MENU OWNER VANTAX',
        jpegThumbnail: thumbBuffer
      }
    },
    participant: '0@s.whatsapp.net'
  }

  const menuText = `
🔐 *MENU OWNER VANTAX*
Livello: Sviluppatore / Creatore Core • Vantax Bot

⚙️ *Gestione Bot & Credenziali*
• ${prefix}impostanome 
• ${prefix}resettanome 
• ${prefix}addowner 
• ${prefix}delowner 
• ${prefix}addperms 
• ${prefix}setppbot 
• ${prefix}prefisso 
• ${prefix}resettaprefisso 

🛡️ *Sicurezza & Protezione* 
• ${prefix}banchat 
• ${prefix}banuser (@) 
• ${prefix}unbanuser (@) 
• ${prefix}addblacklist @user | motivo
• ${prefix}delblacklist @user 
• ${prefix}listblacklist 
• ${prefix}listamuti 
• ${prefix}delprem 

💻 *Gestione Sviluppo & Plugin*
• ${prefix}getfile 
• ${prefix}saveplugin 
• ${prefix}getplugin 
• ${prefix}editplugin

🚪 *Controllo Gruppi & Spostamenti*
• ${prefix}hidetag testo
• ${prefix}join <link> 
• ${prefix}gruppi 
• ${prefix}adminall 
• ${prefix}out 
• ${prefix}outall 

🔧 *Modifiche Database & Logica*
• ${prefix}azzera (@) 
• ${prefix}aggiungi (messaggi) 
• ${prefix}rimuovi (messaggi) 
• ${prefix}addrank (livelli) (@user) 
• ${prefix}delrank (livelli) (@user) 
• ${prefix}lock 

📊 *Diagnostica & Server* 
• ${prefix}sistema 
• ${prefix}dio 

━━━━━━━━━━━━━━━━━━━━━━
⚡ *Vantax Bot* • In caso di bug usa: *${prefix}segnala*
`.trim()

  return conn.sendMessage(m.chat, { text: menuText }, { quoted: fakeLocation })
}

handler.help = ['owner']
handler.tags = ['menu']
handler.command = /^(owner|vantaxowner)$/i
handler.rowner = true

export default handler
