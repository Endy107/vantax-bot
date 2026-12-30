// plugin by endy
const handler = async (m, { conn, text, participants, isOwner, isAdmin, isROwner, isMods }) => {
  try {
    if (!m.isGroup) return m.reply('❌ Questo comando funziona solo nei gruppi.')
    if (m.fromMe || m.sender === conn.user?.jid) return

    if (!isOwner && !isROwner && !isAdmin && !isMods) {
      return m.reply('⛔ Questo comando è riservato allo staff del gruppo.')
    }

    const botJid = conn.user?.jid
      ? String(conn.user.jid).replace(/:\d+@/, '@')
      : null
    const botNumber = String(conn.user?.jid || '')
      .split('@')[0]
      .split(':')[0]
      .replace(/\D+/g, '')

    let users = (participants || [])
      .filter(participant => participant?.id || participant?.jid || participant?.phoneNumber)
      .filter(participant => {
        const ids = [
          participant.id,
          participant.jid,
          participant.phoneNumber
        ]
          .filter(Boolean)
          .map(id => String(id).split('@')[0].split(':')[0].replace(/\D+/g, ''))

        if (botJid && [participant.id, participant.jid, participant.phoneNumber]
          .filter(Boolean)
          .map(String)
          .map(id => id.replace(/:\d+@/, '@'))
          .includes(botJid)) return false

        return !botNumber || !ids.includes(botNumber)
      })
      .map(participant =>
        String(participant.id || participant.jid || participant.phoneNumber)
          .replace(/:\d+@/, '@')
      )
      .filter(Boolean)

    users = [...new Set(users)]

    if (!users.length) {
      return m.reply('⚠️ Nessun utente disponibile da taggare.')
    }

    const quoted = m.quoted
    const viewOnce =
      quoted?.message?.viewOnceMessage ||
      quoted?.message?.viewOnceMessageV2 ||
      quoted?.message?.viewOnceMessageV2Extension ||
      quoted?.viewOnce

    if (quoted && viewOnce) {
      return m.reply('❌ Non puoi usare hidetag su messaggi a visualizzazione singola.')
    }

    if (quoted) {
      const type = quoted.mtype
      const mediaTypes = [
        'imageMessage',
        'videoMessage',
        'audioMessage',
        'documentMessage',
        'stickerMessage'
      ]

      const pollTypes = [
        'pollCreationMessage',
        'pollCreationMessageV2',
        'pollCreationMessageV3'
      ]

      if (pollTypes.includes(type)) {
        const poll = quoted
        const name = poll.name || poll.text || ''
        const options = (poll.options || []).map(option => ({
          optionName: option?.optionName || ''
        }))

        const selectableOptionsCount =
          typeof poll.selectableOptionsCount === 'number'
            ? poll.selectableOptionsCount
            : 1

        await conn.sendMessage(m.chat, {
          pollCreationMessage: {
            name,
            options,
            selectableOptionsCount
          },
          mentions: users
        }, { quoted: m })

        return
      }

      if (mediaTypes.includes(type)) {
        const media = await quoted.download().catch(error => {
          console.error('[Vantax hidetag] Download fallito:', error)
          return null
        })

        if (!media) return m.reply('❌ Impossibile scaricare il messaggio selezionato.')

        if (type === 'imageMessage') {
          return conn.sendMessage(m.chat, {
            image: media,
            caption: text || quoted.text || '',
            mentions: users
          }, { quoted: m })
        }

        if (type === 'videoMessage') {
          return conn.sendMessage(m.chat, {
            video: media,
            caption: text || quoted.text || '',
            mentions: users
          }, { quoted: m })
        }

        if (type === 'audioMessage') {
          return conn.sendMessage(m.chat, {
            audio: media,
            mimetype: quoted.mimetype || 'audio/mp4',
            mentions: users
          }, { quoted: m })
        }

        if (type === 'documentMessage') {
          return conn.sendMessage(m.chat, {
            document: media,
            mimetype: quoted.mimetype,
            fileName: quoted.fileName || 'file',
            caption: text || quoted.text || '',
            mentions: users
          }, { quoted: m })
        }

        if (type === 'stickerMessage') {
          await conn.sendMessage(m.chat, {
            sticker: media
          }, { quoted: m })

          return conn.sendMessage(m.chat, {
            text: users.map(jid => `@${jid.split('@')[0]}`).join(' '),
            mentions: users
          })
        }
      }

      return conn.sendMessage(m.chat, {
        text: text || quoted.text || '',
        mentions: users
      }, { quoted: m })
    }

    if (text) {
      return conn.sendMessage(m.chat, {
        text,
        mentions: users
      }, { quoted: m })
    }

    return m.reply('❌ Inserisci il testo oppure rispondi a un messaggio.')
  } catch (error) {
    console.error('[Vantax hidetag] Errore:', error)
    await m.reply('❌ Si è verificato un errore durante hidetag.')
  }
}

handler.help = ['hidetag', 'totag', 'tag']
handler.tags = ['gruppo']
handler.command = /^(\.?hidetag|\.?totag|\.?tag)$/i
handler.mods = true
handler.group = true
handler.botAdmin = true

export default handler