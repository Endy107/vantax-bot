// plugin by endy
const handler = async (m, { conn }) => {
  const start = process.hrtime.bigint()
  await conn.readMessages([m.key])
  const end = process.hrtime.bigint()

  const latency = (Number(end - start) / 1e6).toFixed(3)
  const uptime = clockString(process.uptime() * 1000)
  const ramUsed = formatBytes(process.memoryUsage().rss)
  const botStart = new Date(Date.now() - process.uptime() * 1000).toLocaleString('it-IT', {
    timeZone: 'Europe/Rome',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })

  const message = `
┏━━━━━━━━━━━━━━━━━━━━━━┓
┃       𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌       ┃
┃         𝐏𝐈𝐍𝐆 𝐂𝐄𝐍𝐓𝐑𝐀𝐋       ┃
┗━━━━━━━━━━━━━━━━━━━━━━┛

      ◇ 𝐒𝐓𝐀𝐓𝐎 𝐃𝐄𝐋 𝐒𝐈𝐒𝐓𝐄𝐌𝐀 ◇

⌁ 𝙇𝙖𝙩𝙚𝙣𝙯𝙖   │ ${latency} ms
⌁ 𝘼𝙩𝙩𝙞𝙫𝙞𝙩𝙖̀   │ ${uptime}
⌁ 𝙈𝙚𝙢𝙤𝙧𝙞𝙖   │ ${ramUsed}
⌁ 𝙎𝙞𝙨𝙩𝙚𝙢𝙖    │ Online

⌁ 𝐀𝐭𝐭𝐢𝐯𝐚𝐳𝐢𝐨𝐧𝐞: ${botStart}

━━━━━━━━━━━━━━━━━━━━━━━━
         𝐕𝐀𝐍𝐓𝐀𝐗 // 𝐁𝐎𝐓
       𝑪𝒐𝒏𝒏𝒆𝒔𝒔𝒊𝒐𝒏𝒆 𝒔𝒕𝒂𝒃𝒊𝒍𝒆
━━━━━━━━━━━━━━━━━━━━━━━━
`.trim()

  await conn.sendMessage(m.chat, {
    text: message,
    contextInfo: {
      externalAdReply: {
        title: 'VANTAX // SYSTEM',
        body: `Core attivo • ${latency} ms`,
        mediaType: 1,
        previewType: 0,
        renderLargerThumbnail: false
      }
    }
  }, { quoted: m })
}

function clockString(ms) {
  const hours = Math.floor(ms / 3600000)
  const minutes = Math.floor((ms % 3600000) / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)

  return [hours, minutes, seconds]
    .map(value => value.toString().padStart(2, '0'))
    .join(':')
}

function formatBytes(bytes) {
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

handler.help = ['ping']
handler.tags = ['info']
handler.command = /^(ping)$/i

export default handler