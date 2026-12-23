//plugin by the punisher & endy
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

let handler = async (m, { conn, text, usedPrefix, command }) => {
    let linkRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i;
    
    if (!text) throw `\`⚠️ Inserisci il link di invito.\`\n\`Esempio: ${usedPrefix + command} https://chat.whatsapp.com/...\``;

    let [, code] = text.match(linkRegex) || [];
    if (!code) throw '`❌ Link di invito WhatsApp non valido.`';

    let waitingMsg = `📡 *Connessione in corso...*\n🤖 *Bot:* ${global.db?.data?.nomedelbot || 'Vantax-Bot'}\n⏳ *Attesa:* 3s`;
    
    await m.reply(waitingMsg);

    await delay(3000);

    try {
        await conn.groupAcceptInvite(code);
        
        let successMsg = `✅ *Ingresso riuscito*\n🤖 *Bot:* ${global.db?.data?.nomedelbot || 'VANTAX BOT'}`;
        
        await m.reply(successMsg);
    } catch (e) {
        throw '`❌ Impossibile entrare nel gruppo: link non valido, scaduto o bot bloccato.`';
    }
};

handler.help = ['join <link>'];
handler.tags = ['owner'];
handler.command = /^(join|entra)$/i;
handler.rowner = true;

export default handler;
