// plugin by endy
const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

function createStyle(name, lower, upper, digits = '0123456789') {
  const source = Array.from(alphabet)
  const target = [...Array.from(lower), ...Array.from(upper), ...Array.from(digits)]

  return {
    name,
    map: Object.fromEntries(
      source.map((char, index) => [char, target[index] || char])
    )
  }
}

const styles = [
  createStyle(
    'Grassetto',
    '𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳',
    '𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙',
    '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗'
  ),
  createStyle(
    'Gotico',
    '𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟',
    '𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅'
  ),
  createStyle(
    'Corsivo',
    '𝑎𝑏𝑐𝑑𝑒𝑓𝑔𝑕𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧',
    '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍'
  ),
  createStyle(
    'Corsivo elegante',
    '𝒶𝒷𝒸𝒹𝑒𝒻𝑔𝒽𝒾𝒿𝓀𝓁𝓂𝓃𝑜𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏',
    '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵'
  ),
  createStyle(
    'Doppia linea',
    '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫',
    '𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ',
    '𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡'
  ),
  createStyle(
    'Monospazio',
    '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣',
    '𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉'
  ),
  createStyle(
    'Cerchiato',
    'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ',
    'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ',
    '⓪①②③④⑤⑥⑦⑧⑨'
  ),
  createStyle(
    'Piccolo',
    'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  ),
  createStyle(
    'Vaporwave',
    'ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ',
    'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ',
    '０１２３４５６７８９'
  ),
  createStyle(
    'Hacker',
    '4bcd3f6h1jk1mn0pqr57uvwxy2',
    '4BCD3F6H1JK1MN0PQR57UVWXY2'
  ),
  createStyle(
    'Greco',
    'αвс∂єƒgнιјκℓмиορφяѕτυνωϰуζ',
    'ΑΒCΔΕFGΗΙJΚΛΜΝΟΡΘЯЅΤЦѴШЖУΖ'
  ),
  createStyle(
    'Ninja',
    '丹乃匚刀モ下ム卄工ﾌズㄥ爪れ口ㄗ尺丂ｲ凵∨山メㄚ乙',
    '丹乃匚刀モ下ム卄工ﾌズㄥ爪れ口ㄗ尺丂ｲ凵∨山メㄚ乙'
  ),
  createStyle(
    'Cyber',
    'ﾑ乃匚刀乇ｷんﾉﾌズﾚ刀のｱq尺丂ｲひ√ｗﾒﾘ乙',
    'ﾑ乃匚刀乇ｷんﾉﾌズﾚ刀のｱQ尺丂ｲひ√Ｗﾒﾘ乙'
  )
]

const convertText = (text, style) =>
  Array.from(text, char => style.map[char] || char).join('')

const getMessageText = message =>
  message?.conversation ||
  message?.extendedTextMessage?.text ||
  ''

const normalizeJid = jid => jid?.split(':')[0]

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text?.trim()) {
    throw `Esempio d'uso: ${usedPrefix + command} Ciao a tutti`
  }

  const menu = [
    '╭━━━━━━━━━━━━━━━━━━━━━━╮',
    '│      𝐕𝐀𝐍𝐓𝐀𝐗 𝐅𝐎𝐍𝐓 𝐒𝐓𝐔𝐃𝐈𝐎      │',
    '╰━━━━━━━━━━━━━━━━━━━━━━╯',
    '',
    `Testo: *${text.trim()}*`,
    '',
    ...styles.map((style, index) =>
      `${index + 1}. ${style.name}: ${convertText('Vantax Bot', style)}`
    ),
    '',
    '_Rispondi a questo messaggio con il numero dello stile._'
  ].join('\n')

  const { key } = await conn.reply(m.chat, menu, m)
  const originalSender = normalizeJid(m.sender)

  let timeout

  const cleanup = () => {
    clearTimeout(timeout)
    conn.ev.off('messages.upsert', handleResponse)
  }

  const handleResponse = async ({ messages }) => {
    const response = messages?.[0]
    if (!response?.message || response.key?.fromMe) return
    if (response.key?.remoteJid !== m.chat) return

    const sender = normalizeJid(response.key?.participant || response.key?.remoteJid)
    if (sender !== originalSender) return

    const context = response.message?.extendedTextMessage?.contextInfo
    if (context?.stanzaId !== key.id) return

    const choice = getMessageText(response.message).trim()
    if (!/^\d+$/.test(choice) || !styles[Number(choice) - 1]) {
      cleanup()
      await conn.reply(m.chat, 'Numero stile non valido. Rilancia il comando `.font` e scegli un numero dalla lista.', m)
      return
    }

    cleanup()
    const selectedStyle = styles[Number(choice) - 1]
    await conn.sendMessage(
      m.chat,
      { text: convertText(text.trim(), selectedStyle) },
      { quoted: m }
    )
  }

  conn.ev.on('messages.upsert', handleResponse)
  timeout = setTimeout(cleanup, 2 * 60 * 1000)
  timeout.unref?.()
}

handler.help = ['font <testo>']
handler.tags = ['tools']
handler.command = /^(font)$/i

export default handler