// plugin by endy
const handler = async (m, { conn }) => {
  const staff = [
    { name: 'Mortex', displayName: '𝑴𝒐𝒓𝒕𝒆𝒙', number: '97577580412', role: 'Sviluppatore' },
    { name: 'Endy', displayName: '𝙴𝚗𝚍𝚢', number: '393501989497', role: 'Sviluppatore' },
    { name: 'Punisher', displayName: '𝐏𝐮𝐧𝐢𝐬𝐡𝐞𝐫', number: '79524931364', role: 'Staff' },
    { name: 'Entor', displayName: '𝓔𝓷𝓽𝓸𝓻', number: '56946339726', role: 'Staff' },
    { name: 'Roby', displayName: '𝕽𝖔𝖇𝖞', number: '393513766377', role: 'Staff' }
  ]

  const developers = staff.filter(member => member.role === 'Sviluppatore')
  const moderators = staff.filter(member => member.role === 'Staff')
  const botNumber = '5735061109'

  const formatMembers = members => members
    .map(member =>
      `│ • ${member.displayName}\n│   Ruolo: *${member.role}*\n│   Contatto: @${member.number}`
    )
    .join('\n│\n')

  const text = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐒𝐓𝐀𝐅𝐅 𝐔𝐅𝐅𝐈𝐂𝐈𝐀𝐋𝐄      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 🤖 𝐁𝐎𝐓 」
│ Nome: *${global.nomebot || 'VANTAX BOT'}*
│ Versione: *${global.versione}*
│ Numero: +${botNumber}
└──────────────────────

┌─「 👑 𝐒𝐕𝐈𝐋𝐔𝐏𝐏𝐀𝐓𝐎𝐑𝐈 」
${formatMembers(developers)}
└──────────────────────

┌─「 🛡️ 𝐒𝐓𝐀𝐅𝐅 」
${formatMembers(moderators)}
└──────────────────────

       𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐒𝐓𝐀𝐅𝐅
`.trim()

  await conn.reply(m.chat, text, m, {
    ...global.fake,
    contextInfo: {
      ...(global.fake?.contextInfo || {}),
      mentionedJid: staff.map(member => `${member.number}@s.whatsapp.net`),
      externalAdReply: {
        renderLargerThumbnail: true,
        title: 'VANTAX // STAFF UFFICIALE',
        body: 'Sviluppatori e staff',
        mediaType: 1,
        thumbnailUrl: 'https://ibb.co/fdGQtgRJ/aizenginnigga.jpg'
      }
    }
  })

  await conn.sendMessage(m.chat, {
    contacts: {
      displayName: 'Staff Vantax',
      contacts: staff.map(member => ({
        vcard: `BEGIN:VCARD
VERSION:3.0
FN:${member.name}
ORG:Vantax-Bot - ${member.role}
TEL;type=CELL;type=VOICE;waid=${member.number}:+${member.number}
END:VCARD`
      }))
    }
  }, { quoted: m })

  await m.react('🛡️')
}

handler.help = ['staff']
handler.tags = ['main']
handler.command = ['staff', 'moderatori', 'collaboratori', 'developer']

export default handler