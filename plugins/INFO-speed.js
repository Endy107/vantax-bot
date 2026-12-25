// plugin by endy
import { totalmem, freemem, cpus } from 'os'
import process from 'process'
import speed from 'performance-now'

const formatBytes = (bytes) => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = bytes
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  return `${size.toFixed(2)} ${units[unitIndex]}`
}

const cpuModel = cpus()[0].model
  .replace(/(TM|CPU|@.*?)|\(.*?\)/gi, '')
  .replace(/\s+/g, ' ')
  .trim()

const handler = async (m, { conn }) => {
  const p = speed()
  await conn.sendPresenceUpdate('composing', m.chat)

  const ping = speed() - p
  const uptime = fancyClock(process.uptime() * 1000)
  const ramTot = totalmem()
  const ramFree = freemem()
  const ramUsed = ramTot - ramFree
  const ramBot = process.memoryUsage().rss
  const ramPerc = ((ramUsed / ramTot) * 100).toFixed(1)
  const cpuThreads = cpus().length

  const text = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐒𝐓𝐀𝐓𝐒 𝐂𝐄𝐍𝐓𝐄𝐑       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 𝐒𝐄𝐒𝐒𝐈𝐎𝐍𝐄 」
│ 👤 Operatore: ${m.pushName || 'User'}
│ 📡 Network: Online
│ ⚡ Ping: ${ping.toFixed(2)} ms
└──────────────────────

┌─「 𝐏𝐄𝐑𝐅𝐎𝐑𝐌𝐀𝐍𝐂𝐄 」
│ 🕒 Uptime: ${uptime}
│ 🚀 Velocità: ${ping < 100 ? 'Eccellente' : 'Stabile'}
└──────────────────────

┌─「 𝐌𝐄𝐌𝐎𝐑𝐘 」
│ 💾 RAM totale: ${formatBytes(ramTot)}
│ 📊 RAM in uso: ${formatBytes(ramUsed)} (${ramPerc}%)
│ 🤖 RAM Vantax-Bot: ${formatBytes(ramBot)}
└──────────────────────

┌─「 𝐇𝐀𝐑𝐃𝐖𝐀𝐑𝐄 」
│ 📟 Processore: ${cpuModel}
│ 🔁 Core/Threads: ${cpuThreads}
│ 🧬 Platform: Linux/Node.js
└──────────────────────

       𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐎𝐍𝐋𝐈𝐍𝐄
`.trim()

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      externalAdReply: {
        title: 'VANTAX // SYSTEM',
        body: 'Analisi prestazioni in tempo reale',
        mediaType: 1,
        renderLargerThumbnail: false,
        thumbnailUrl: 'https://files.catbox.moe/izgbpl.jpg',
        sourceUrl: 'https://whatsapp.com/channel/0029Vb93WAw2UPBQC7B0ZR27'
      }
    }
  }, { quoted: m })

  await m.react('⚡')
}

handler.help = ['speed']
handler.tags = ['info']
handler.command = ['speed', 'velocita', 'speedtest', 'ping']

export default handler

function fancyClock(ms) {
  const d = Math.floor(ms / (1000 * 60 * 60 * 24))
  const h = Math.floor(ms / (1000 * 60 * 60)) % 24
  const m = Math.floor(ms / (1000 * 60)) % 60
  const s = Math.floor(ms / 1000) % 60
  return `${d}g ${h}o ${m}m ${s}s`
}