// Plugin by Endy

const handler = async (m, { conn, usedPrefix: prefix }) => {
  const menuText = `
👑 *MENU ADMIN VANTAX*
Privilegi Amministratore • Vantax Bot

👥 *Gestione Utenti*
• ${prefix}promuovi / p 
• ${prefix}retrocedi / r 
• ${prefix}kick
• ${prefix}richieste 

⚙️ *Impostazioni Gruppo*
• ${prefix}aperto / apri 
• ${prefix}chiuso / chiudi 
• ${prefix}setwelcome 
• ${prefix}setbye 
• ${prefix}reimposta 
• ${prefix}nomegp
• ${prefix}bio 

🛡️ *Controllo & Moderazione*
• ${prefix}warn @user
• ${prefix}unwarn @user
• ${prefix}warnlist 
• ${prefix}warninfo @user   
• ${prefix}muta @user  
• ${prefix}smuta @user 

📢 *Menzioni & Tag*
• ${prefix}hidetag testo (mod: max 6, salta AFK) 
• ${prefix}admins 

🔧 *Strumenti & Utility*
• ${prefix}pin 
• ${prefix}unpin 
• ${prefix}del 
• ${prefix}s 
• ${prefix}wm 
• ${prefix}pfp @tag 

📊 *Info & Sistema*
• ${prefix}infogruppo 
• ${prefix}staff 
• ${prefix}ping 
• ${prefix}link / linkqr 
• ${prefix}segnala 

🃏 *Fun & Mod*
• ${prefix}addmod @user 
• ${prefix}delmod @user 
• ${prefix}mods 
• ${prefix}nuke 

━━━━━━━━━━━━━━━━━━━━━━
⚡ *Vantax Bot* • In caso di bug usa: *${prefix}segnala*
`.trim()

  return conn.sendMessage(m.chat, { text: menuText }, { quoted: m })
}

handler.help = ["admin"]
handler.tags = ["menu"]
handler.command = /^(admin|menuadmin|vantaxadmin)$/i

export default handler
