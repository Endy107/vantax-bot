//plugin by the punisher
import { execSync } from 'child_process'

let handler = async (m, { conn, text }) => {
  if (conn.user.jid !== conn.user.jid) return 

  try {
    await m.react('🔄')

    execSync('git fetch')
    let status = execSync('git status -uno', { encoding: 'utf-8' })

    if (status.includes('Your branch is up to date') || status.includes('nothing to commit')) {
      await conn.reply(m.chat, '✨ *Nessun aggiornamento disponibile.*\n_Il sistema è già all\'ultima versione._', m)
      await m.react('👍')
      return
    }

    let updateOutput = execSync('git reset --hard && git pull --stat' + (m.fromMe && text ? ' ' + text : ''), { encoding: 'utf-8' })

    let fileDetails = parseGitFileDetails(updateOutput)

    let reportFiles = fileDetails.map((f, i) => {
      return `📄 *#${i + 1} • ${f.name}*\n   ↳ *+* ${f.ins} righe aggiunte  |  *-* ${f.del} righe rimosse`
    }).join('\n')

    let message = `
╭───〔 *SYSTEM UPDATE* 〕───╮
│  📦 *Sincronizzazione completata*
╰──────────────────────────╯

${reportFiles || '_Dettagli file non disponibili_'}

────────────────────────────
⚡ *Aggiornamento applicato con successo.*`.trim()

    await conn.reply(m.chat, message, m)
    await m.react('✅')

  } catch (err) {
    await conn.reply(m.chat, `⚠️ *AGGIORNAMENTO FALLITO*\n\n\`\`\`${err.message}\`\`\``, m)
    await m.react('❌')
  }
}

function parseGitFileDetails(output) {
  const lines = output.split('\n')
  const files = []

  const fileLineRegex = /^\s+(.+)\s+\|\s+(\d+)\s+(.+)$/

  for (let line of lines) {
    let match = line.match(fileLineRegex)
    if (match) {
      let name = match[1].trim()
      let totalChanges = match[2]
      let plusMinus = match[3]

      let ins = (plusMinus.match(/\+/g) || []).length
      let del = (plusMinus.match(/-/g) || []).length

      files.push({ name, ins, del })
    }
  }
  return files
}

handler.help = ['aggiorna']
handler.tags = ['creatore']
handler.command = ['aggiorna', 'update', 'aggiornabot']

export default handler
