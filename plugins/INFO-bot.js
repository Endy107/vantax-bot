// plugin by endy 

const handler = async (m, { conn, usedPrefix }) => {
  if (!global.db.data.settings) global.db.data.settings = {}
  if (!global.db.data.settings[conn.user.jid]) {
    global.db.data.settings[conn.user.jid] = {}
  }

  const bot = global.db.data.settings[conn.user.jid]
  const users = global.db.data.users || {}
  const stats = global.db.data.stats || {}
  const plugins = Object.values(global.plugins || {})

  const ownerNumber = global.owner?.[0]?.[0]
  const ownerJid = ownerNumber
    ? (String(ownerNumber).includes('@')
        ? String(ownerNumber)
        : `${ownerNumber}@s.whatsapp.net`)
    : null
  const ownerName = ownerJid ? `@${ownerJid.split('@')[0]}` : 'Non impostato'

  const status = (value) => value ? '🟢 Attivo' : '🔴 Disattivo'
  const features = [
    ['Anti-privato', bot.antiprivato],
    ['Restrizioni', bot.restrict],
    ['Lettura automatica', bot.autoread],
    ['Sub-bot', bot.jadibotmd]
  ]

  const featureRows = features
    .map(([name, value]) => `│  ${status(value)}  ${name}`)
    .join('\n')

  const uptime = formatUptime(process.uptime() * 1000)
  const totalUsers = Object.keys(users).length
  const totalCommands = Object.values(stats)
    .reduce((total, stat) => total + (Number(stat?.total) || 0), 0)
  const totalPlugins = plugins.filter(plugin => plugin?.help && plugin?.tags).length
  const activePlugins = plugins.filter(plugin => !plugin?.disabled).length

  const start = process.hrtime.bigint()
  const end = process.hrtime.bigint()
  const latency = (Number(end - start) / 1e6).toFixed(4)

  let profilePicture
  try {
    profilePicture = await conn.profilePictureUrl(conn.user.jid, 'image')
  } catch {
    profilePicture = 'https://i.ibb.co/BKHtdBNp/default-avatar-profile-icon-1280x1280.jpg'
  }

  const message = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐁𝐎𝐓 𝐃𝐀𝐒𝐇𝐁𝐎𝐀𝐑𝐃      │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 𝐈𝐍𝐅𝐎 𝐁𝐎𝐓 」
│ 👑 𝐂𝐫𝐞𝐚𝐭𝐨𝐫𝐞: ${ownerName}
│ ⚡ 𝐋𝐚𝐭𝐞𝐧𝐳𝐚: ${latency} ms
│ ⏱️ 𝐔𝐩𝐭𝐢𝐦𝐞: ${uptime}
│ 🔑 𝐏𝐫𝐞𝐟𝐢𝐬𝐬𝐨: ${usedPrefix}
│ 🌐 𝐌𝐨𝐝𝐚𝐥𝐢𝐭𝐚̀: ${bot.public ? 'Pubblica' : 'Privata'}
└──────────────────────

┌─「 𝐒𝐓𝐀𝐓𝐈𝐒𝐓𝐈𝐂𝐇𝐄 」
│ 🧩 Plugin caricati: ${toNum(totalPlugins)}
│ ✅ Plugin attivi: ${toNum(activePlugins)}
│ 👥 Utenti registrati: ${toNum(totalUsers)}
│ 📊 Comandi eseguiti: ${toNum(totalCommands)}
└──────────────────────

┌─「 𝐒𝐓𝐀𝐓𝐎 𝐅𝐔𝐍𝐙𝐈𝐎𝐍𝐈 」
${featureRows}
└──────────────────────

       𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐎𝐍𝐋𝐈𝐍𝐄
`.trim()

  await conn.reply(m.chat, message, m, {
    mentions: ownerJid ? [ownerJid] : [],
    contextInfo: {
      ...(global.fake?.contextInfo || {}),
      externalAdReply: {
        title: 'VANTAX // BOT DASHBOARD',
        body: `Sistema online • ${latency} ms`,
        thumbnailUrl: profilePicture,
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  })
}

handler.help = ['infobot']
handler.tags = ['info']
handler.command = ['infobot']

export default handler

function toNum(number) {
  if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`
  if (number >= 1_000) return `${(number / 1_000).toFixed(1)}k`
  return String(number)
}

function formatUptime(ms) {
  const totalSeconds = Math.floor(ms / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [
    days && `${days}g`,
    hours && `${hours}h`,
    minutes && `${minutes}m`,
    `${seconds}s`
  ].filter(Boolean).join(' ')
}