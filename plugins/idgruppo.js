// Plugin by Endy
let handler = async (m, { conn }) => {
    let groupId = m.chat
    await conn.reply(m.chat, `*ecco l'ID di questo gruppo:* \n\`${groupId}\``, m)
}

handler.command = ['id', 'idgruppo', 'jid']

export default handler