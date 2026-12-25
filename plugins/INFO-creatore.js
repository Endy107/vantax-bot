// plugin by Endy 

let handler = async (m, { conn }) => {
let text = `
╭━━━━━━━━━━━╮
┃   👑 *OWNER* 👑   
╰━━━━━━━━━━━╯

✨ *Contatti ufficiali*

📞 *WhatsApp*
mortex: wa.me/97577580412
endy: wa.me/393501989497

📸 *Instagram*
@endy11._71

💻 *GitHub*
https://github.com/Endy107/vantax-bot


━━━━━━━━━━━━━━━━━━━━
😈 *VANTAX DOMINA*
⚡ Potere. Stile. Controllo.
━━━━━━━━━━━━━━━━━━━━
`

await conn.sendMessage(m.chat, { text }, { quoted: m })
}

handler.help = ['owner']
handler.tags = ['info']
handler.command = ['owner']

export default handler