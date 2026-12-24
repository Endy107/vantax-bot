// Plugin fun-winx.js per Vantax-Bot
const WINX_FAIRIES = [
  {
    name: 'Bloom',
    power: 'Fiamma del Drago',
    transformation: 'Enchantix / Believix',
    quote: 'Il fuoco dentro di me non si spegne mai!'
  },
  {
    name: 'Stella',
    power: 'Sole e Luna',
    transformation: 'Harmonix / Sirenix',
    quote: 'La moda è una forma di magia!'
  },
  {
    name: 'Flora',
    power: 'Natura',
    transformation: 'Enchantix / Butterflix',
    quote: 'Ogni fiore ha una voce da ascoltare.'
  },
  {
    name: 'Musa',
    power: 'Musica',
    transformation: 'Harmonix / Bloomix',
    quote: 'Il ritmo muove ogni cosa.'
  },
  {
    name: 'Tecna',
    power: 'Tecnologia',
    transformation: 'Believix / Mythix',
    quote: 'Calcolo completato: magia al 100%.'
  },
  {
    name: 'Aisha (Layla)',
    power: 'Fluidi e Morphix',
    transformation: 'Enchantix / Sirenix',
    quote: 'Sempre pronta a scendere in campo!'
  },
  {
    name: 'Roxy',
    power: 'Animali',
    transformation: 'Believix',
    quote: 'Le creature hanno bisogno di noi.'
  }
];

const handler = async (m, { conn }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const fairy = WINX_FAIRIES[Math.floor(Math.random() * WINX_FAIRIES.length)];
  const affinity = Math.floor(Math.random() * 51) + 50; // 50% - 100%

  const barLength = 10;
  const filled = Math.round((affinity / 100) * barLength);
  const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

  const msg =
    `🧚‍♀️ *WINX CLUB TEST*\n\n` +
    `• *Utente:* @${target.split('@')[0]}\n` +
    `• *Fata:* *${fairy.name}*\n` +
    `• *Potere:* ${fairy.power}\n` +
    `• *Trasformazione:* ${fairy.transformation}\n` +
    `• *Affinità magica:* *${affinity}%* [${bar}]\n\n` +
    `_"${fairy.quote}"_`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [target],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Fun Winx Club',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['winx [@utente]'];
handler.tags = ['fun'];
handler.command = /^(winx|fata|winxclub)$/i;
handler.group = true;

export default handler;