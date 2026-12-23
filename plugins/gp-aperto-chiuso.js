//plugin by the punisher
let handler = async (m, { conn, command }) => {
    const isOpening = command === 'aperto'
    const status = isOpening ? 'not_announcement' : 'announcement'
    
    await conn.sendMessage(m.chat, { react: { text: isOpening ? '🟢' : '🔴', key: m.key } })
    await conn.groupSettingUpdate(m.chat, status)

    const message = isOpening 
        ? "┏━━━━━━━━━━━━━━━━━━━┓\n   🟢 *GRUPPO APERTO*\n┗━━━━━━━━━━━━━━━━━━━┛\n\n_La chat è ora attiva per tutti i membri. Mantenete un comportamento rispettoso._"
        : "┏━━━━━━━━━━━━━━━━━━━┓\n   🔴 *GRUPPO CHIUSO*\n┗━━━━━━━━━━━━━━━━━━━┛\n\n_La chat è stata temporaneamente bloccata. Solo gli amministratori possono inviare messaggi._"

    const buttons = [
        {
            buttonId: isOpening ? '.chiuso' : '.aperto',
            buttonText: { displayText: isOpening ? '🔴 Chiudi Chat' : '🟢 Apri Chat' },
            type: 1
        }
    ]

    const buttonMessage = {
        text: message,
        footer: '⚡ Gestione Rapida Gruppo',
        buttons: buttons,
        headerType: 1,
        contextInfo: {
            externalAdReply: {
                title: isOpening ? 'STATUS: ONLINE' : 'STATUS: LOCKED',
                body: `Sistema ${global.db?.data?.nomedelbot || 'BOT'}`,
                thumbnailUrl: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?q=80&w=500', 
                sourceUrl: '',
                mediaType: 1,
                renderLargerThumbnail: false
            },
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363407063409735@newsletter',
                newsletterName: `⚡ ${global.db?.data?.nomedelbot || 'Vantax-Bot'} ⚡`,
                serverMessageId: 143
            }
        }
    }

    await conn.sendMessage(m.chat, buttonMessage, { quoted: m })
}

handler.help = ['aperto', 'chiuso']
handler.tags = ['group']
handler.command = /^(aperto|chiuso)$/i
handler.admin = true
handler.botAdmin = true

export default handler
