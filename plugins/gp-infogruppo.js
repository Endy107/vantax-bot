// plugin by endy
const handler = async (m, { conn }) => {
  if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')

  const progress = percent => {
    const total = 20
    const filled = Math.floor(percent * total / 100)
    return `${'█'.repeat(filled)}${'▒'.repeat(total - filled)} ${percent}%`
  }

  const title = '⚡ *VANTAX // SCANSIONE GRUPPO*'
  const msg = await conn.sendMessage(m.chat, {
    text: `${title}\nAvvio diagnostica...\n\n${progress(5)}`
  }, { quoted: m })

  const update = async (percent, text) => {
    await conn.sendMessage(m.chat, {
      text: `${title}\n${text}\n\n${progress(percent)}`,
      edit: msg.key
    })
  }

  await new Promise(resolve => setTimeout(resolve, 700))
  await update(30, 'Raccolta informazioni')
  await new Promise(resolve => setTimeout(resolve, 700))
  await update(60, 'Analisi membri')
  await new Promise(resolve => setTimeout(resolve, 700))
  await update(85, 'Verifica impostazioni')
  await new Promise(resolve => setTimeout(resolve, 700))
  await update(100, 'Scansione completata')

  const metadata = await conn.groupMetadata(m.chat)
  const members = metadata.participants || []
  const admins = members.filter(participant => participant.admin)
  const totalMembers = members.length
  const adminPercentage = totalMembers
    ? Math.floor((admins.length / totalMembers) * 100)
    : 0

  const createdAt = metadata.creation
    ? new Date(metadata.creation * 1000)
    : null
  const createdDate = createdAt
    ? createdAt.toLocaleDateString('it-IT')
    : 'Non disponibile'
  const daysActive = createdAt
    ? Math.floor((Date.now() - createdAt.getTime()) / 86400000)
    : 'Non disponibile'

  const chatData = global.db?.data?.chats?.[m.chat] || {}
  let totalMessages = Number(chatData.totalmsg) || 0

  if (!totalMessages && chatData.topUsers) {
    totalMessages = Object.values(chatData.topUsers)
      .reduce((sum, value) => sum + (Number(value) || 0), 0)
  }

  if (!totalMessages && chatData.users) {
    totalMessages = Object.values(chatData.users)
      .reduce((sum, user) => sum + (Number(user?.messages) || 0), 0)
  }

  const creatorJid = metadata.owner || metadata.subjectOwner || null
  const creatorMention = creatorJid ? `@${creatorJid.split('@')[0]}` : 'Non disponibile'
  const adminLines = admins.map(admin => {
    const jid = admin.id || admin.jid
    return jid ? `│ • @${jid.split('@')[0]}` : null
  }).filter(Boolean)

  const mentions = [
    ...admins.map(admin => admin.id || admin.jid).filter(Boolean),
    ...(creatorJid ? [creatorJid] : [])
  ]

  const announcementStatus = metadata.announce
    ? 'Solo gli admin possono scrivere'
    : 'Chat aperta a tutti'
  const restrictionStatus = metadata.restrict
    ? 'Solo gli admin possono modificare le info'
    : 'Tutti possono modificare le info'

  try {
    await conn.sendMessage(m.chat, { delete: msg.key })
  } catch (error) {
    console.error('[Vantax] Impossibile eliminare il messaggio di scansione:', error)
  }

  const report = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐒𝐘𝐒𝐓𝐄𝐌      │
│       𝐆𝐑𝐎𝐔𝐏 𝐑𝐄𝐏𝐎𝐑𝐓       │
╰━━━━━━━━━━━━━━━━━━━━━━╯

┌─「 👥 𝐈𝐍𝐅𝐎 𝐆𝐑𝐔𝐏𝐏𝐎 」
│ 📛 Nome: *${metadata.subject || 'Senza nome'}*
│ 👑 Creatore: ${creatorMention}
│ 📅 Creato il: ${createdDate}
│ ⏳ Attivo da: ${daysActive}${typeof daysActive === 'number' ? ' giorni' : ''}
│ 📝 Descrizione: ${metadata.desc || 'Nessuna descrizione'}
└──────────────────────

┌─「 📊 𝐒𝐓𝐀𝐓𝐈𝐒𝐓𝐈𝐂𝐇𝐄 」
│ 👤 Membri: *${totalMembers}*
│ 🛡️ Admin: *${admins.length}* (${adminPercentage}%)
│ 💬 Messaggi registrati: *${totalMessages}*
└──────────────────────

┌─「 🔒 𝐈𝐌𝐏𝐎𝐒𝐓𝐀𝐙𝐈𝐎𝐍𝐈 」
│ 📣 Messaggi: ${announcementStatus}
│ ⚙️ Info gruppo: ${restrictionStatus}
└──────────────────────

┌─「 🛡️ 𝐀𝐌𝐌𝐈𝐍𝐈𝐒𝐓𝐑𝐀𝐓𝐎𝐑𝐈 」
${adminLines.length ? adminLines.join('\n') : '│ Nessun admin trovato'}
└──────────────────────

       𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐆𝐑𝐎𝐔𝐏 𝐒𝐓𝐀𝐓𝐔𝐒
`.trim()

  await conn.sendMessage(m.chat, {
    text: report,
    contextInfo: { mentionedJid: mentions },
    buttons: [
      { buttonId: '.link', buttonText: { displayText: '🔗 Link gruppo' }, type: 1 },
      { buttonId: '.menu', buttonText: { displayText: '📜 Menu principale' }, type: 1 }
    ],
    headerType: 1
  }, { quoted: m })
}

handler.help = ['infogruppo']
handler.tags = ['group']
handler.command = ['infogruppo', 'groupinfo', 'infogc']
handler.group = true

export default handler