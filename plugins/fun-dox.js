// plugin by endy
const BOT_NAME = global.nomebot || 'VANTAX BOT'

const AURAS = [
  'leggenda vivente della chat',
  'energia da protagonista',
  'mistero avvolto in un meme',
  'modalità risparmio energetico',
  'presenza scenica non verificata'
]

const SNACK_STATUS = [
  'scorte in esaurimento critico',
  'condivisione richiesta dal gruppo',
  'riserva segreta sotto il letto',
  'livello patatine: diplomaticamente delicato',
  'probabile dipendenza dai biscotti'
]

const GROUP_TITLES = [
  'Custode ufficiale dei meme',
  'Ministro dei vocali lunghi',
  'Campione di “arrivo subito”',
  'Responsabile delle notifiche ignorate',
  'Difensore della chat alle tre di notte',
  'Esperto di messaggi mandati per sbaglio',
  'Gran Maestro delle reaction'
]

const CHAT_HABITS = [
  'legge il messaggio e risponde mentalmente',
  'invia “ahah” con intensità variabile',
  'compare quando si parla di cibo',
  'ha almeno un meme pronto per ogni occasione',
  'usa il gruppo come calendario non ufficiale',
  'potrebbe avere 47 chat non lette',
  'manda un vocale che poteva essere una frase'
]

const SUPERPOWERS = [
  'trova il messaggio giusto dopo 900 scroll',
  'ricorda una figuraccia del gruppo dal 2019',
  'capisce il contesto da una sola emoji',
  'sparisce appena qualcuno propone una riunione',
  'risponde “ci sono” senza sapere a cosa',
  'individua un errore di battitura a chilometri'
]

const AWARDS = [
  'Premio “visualizzato con eleganza”',
  'Medaglia al merito per la presenza intermittente',
  'Coppa Vantax per il meme fuori contesto',
  'Riconoscimento “era solo uno scherzo”',
  'Premio speciale per il tempismo discutibile',
  'Targa d’onore: sopravvissuto a 200 notifiche'
]

const VIBES = [
  'caos organizzato',
  'tranquillità apparente',
  'dramma in quattro atti',
  'entusiasmo a intermittenza',
  'meme e diplomazia',
  'misteriosa calma prima del prossimo vocale'
]

const pick = list => list[Math.floor(Math.random() * list.length)]
const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min

const handler = async (m, { conn }) => {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || m.sender
  let name = String(target).split('@')[0]

  try {
    name = await conn.getName(target) || name
  } catch {
    // Se il nome non è disponibile, usa il numero visibile nel JID.
  }

  const vibe = pick(VIBES)
  const chatHabit = pick(CHAT_HABITS)
  const superpower = pick(SUPERPOWERS)
  const award = pick(AWARDS)
  const snack = pick(SNACK_STATUS)
  const aura = pick(AURAS)
  const title = pick(GROUP_TITLES)

  const stats = {
    'Aura da protagonista': `${randomInt(61, 100)}%`,
    'Presenza nella chat': `${randomInt(20, 98)}%`,
    'Probabilità di rispondere “arrivo”': `${randomInt(70, 99)}%`,
    'Meme inviati mentalmente': randomInt(12, 999),
    'Vocali che iniziano con “allora”': randomInt(1, 17),
    'Livello di mistero': `${randomInt(40, 100)}/100`,
    'Resistenza alle notifiche': `${randomInt(5, 95)}/100`,
    'Possibilità di portare snack': `${randomInt(1, 100)}%`
  }

  const reportLines = [
    `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮`,
    `│       𝐕𝐀𝐍𝐓𝐀𝐗 𝐅𝐔𝐍 𝐒𝐂𝐀𝐍       │`,
    `│       𝐑𝐄𝐏𝐎𝐑𝐓 𝐏𝐀𝐑𝐎𝐃𝐈𝐒𝐓𝐈𝐂𝐎       │`,
    `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
    '',
    `🎭 PROFILO DI FANTASIA`,
    `• Soggetto: ${name}`,
    `• Titolo nel gruppo: ${title}`,
    `• Aura rilevata dai dadi: ${aura}`,
    `• Vibe generale: ${vibe}`,
    '',
    `📊 STATISTICHE INVENTATE`,
    ...Object.entries(stats).map(([label, value]) => `• ${label}: ${value}`),
    '',
    `💬 ABITUDINI PRESUNTE (PER SCHERZO)`,
    `• Comportamento tipico: ${chatHabit}`,
    `• Superpotere: ${superpower}`,
    `• Rapporto con gli snack: ${snack}`,
    `• Stile di messaggistica: ${pick([
      'risposta breve, pensiero profondo',
      'tre emoji valgono più di mille parole',
      'messaggio semplice con finale imprevedibile',
      'vocale in formato director’s cut',
      'presenza scenica e poi silenzio radio'
    ])}`,
    `• Reazione più probabile: ${pick(['😂', '👀', '🫡', '🍕', '💀', '✨'])}`,
    '',
    `🏆 RICONOSCIMENTI`,
    `• ${award}`,
    `• Candidato/a a: ${pick([
      '“miglior ingresso casuale in chat”',
      '“risposta più attesa della settimana”',
      '“meme che nessuno aveva chiesto ma tutti volevano”',
      '“miglior sparizione dopo aver scritto ‘un attimo’”'
    ])}`,
    '',
    `🔮 PREVISIONE DEL GRUPPO`,
    `• Prossima missione: ${pick([
      'mandare un meme e negare ogni responsabilità',
      'recuperare una conversazione persa tra i vocali',
      'promettere di rispondere dopo aver finito una cosa',
      'apparire appena qualcuno nomina la cena',
      'scrivere “che succede?” dopo 86 messaggi'
    ])}`,
    `• Probabilità di successo: ${randomInt(50, 100)}%`,
    `• Esito: ${pick([
      'successo accompagnato da applausi immaginari',
      'missione rimandata a data da destinarsi',
      'obiettivo raggiunto grazie a un meme',
      'il gruppo sta ancora aspettando aggiornamenti'
    ])}`,
    '',
    `🧪 METODOLOGIA`,
    `Questo report è stato composto con scelte casuali e umorismo.`,
    `Non è stata eseguita alcuna scansione, ricerca o raccolta di dati.`,
    `Le statistiche, le abitudini e le previsioni sono inventate.`,
    '',
    `Generato da ${BOT_NAME} • ${new Date().toLocaleString('it-IT')}`,
    `Solo per gioco — nessun dato personale analizzato.`
  ]

  const report = reportLines.join('\n')
  await conn.sendMessage(m.chat, {
    text: report,
    mentions: [target]
  }, { quoted: m })

  try {
    const pdf = createPdfBuffer(report)
    const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'utente'

    await conn.sendMessage(m.chat, {
      document: pdf,
      mimetype: 'application/pdf',
      fileName: `Vantax_Report_Parodia_${safeName}.pdf`,
      caption: `📄 Report parodistico di ${name}. Tutti i risultati sono inventati.`
    }, { quoted: m })
  } catch (error) {
    console.error('[Vantax Fun Scan PDF] Errore nella creazione o nell’invio:', error)
    await m.reply('⚠️ Il report è stato inviato, ma non è stato possibile allegare il PDF.')
  }
}

function pdfSafe(value) {
  return String(value)
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
}

function escapePdf(value) {
  return pdfSafe(value).replace(/[\\()]/g, '\\$&')
}

function wrapLine(value, maxLength = 88) {
  const words = pdfSafe(value).split(/\s+/)
  const lines = []
  let current = ''

  for (const word of words) {
    if (!word) continue

    if (current && `${current} ${word}`.length > maxLength) {
      lines.push(current)
      current = word
    } else {
      current = current ? `${current} ${word}` : word
    }
  }

  if (current) lines.push(current)
  return lines
}

function createPdfBuffer(text) {
  const lines = text
    .split('\n')
    .flatMap(line => line ? wrapLine(line) : [''])

  const linesPerPage = 54
  const pages = []

  for (let index = 0; index < lines.length; index += linesPerPage) {
    pages.push(lines.slice(index, index + linesPerPage))
  }

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  ]

  const pageRefs = pages
    .map((_, index) => `${5 + index * 2} 0 R`)
    .join(' ')

  objects[1] = `<< /Type /Pages /Kids [${pageRefs}] /Count ${pages.length} >>`

  pages.forEach((pageLines, pageIndex) => {
    const pageObjectId = 5 + pageIndex * 2
    const contentObjectId = pageObjectId + 1

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Contents ${contentObjectId} 0 R ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`
    )

    const stream = pageLines.map((line, lineIndex) => {
      const font = lineIndex === 0 ? 'F2' : 'F1'
      const size = lineIndex === 0 ? 14 : 10
      const y = 790 - lineIndex * 13
      return `BT /${font} ${size} Tf 50 ${y} Td (${escapePdf(line)}) Tj ET`
    }).join('\n')

    objects.push(
      `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\n` +
      `stream\n${stream}\nendstream`
    )
  })

  let output = '%PDF-1.4\n'
  const offsets = []

  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(output, 'latin1'))
    output += `${index + 1} 0 obj\n${body}\nendobj\n`
  })

  const xrefOffset = Buffer.byteLength(output, 'latin1')
  output += `xref\n0 ${objects.length + 1}\n`
  output += '0000000000 65535 f \n'
  offsets.forEach(offset => {
    output += `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  output +=
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`

  return Buffer.from(output, 'latin1')
}

handler.help = ['dox [@utente]']
handler.tags = ['giochi']
handler.command = /^dox$/i
handler.group = true

export default handler