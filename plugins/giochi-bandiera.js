// Plugin giochi-bandiera.js per Vantax-Bot
const FLAGS = [
  { flag: '🇮🇹', names: ['italia', 'italy'] },
  { flag: '🇫🇷', names: ['francia', 'france'] },
  { flag: '🇩🇪', names: ['germania', 'germany'] },
  { flag: '🇪🇸', names: ['spagna', 'spain'] },
  { flag: '🇵🇹', names: ['portogallo', 'portugal'] },
  { flag: '🇬🇧', names: ['regno unito', 'inghilterra', 'uk', 'united kingdom', 'gran bretagna'] },
  { flag: '🇺🇸', names: ['stati uniti', 'usa', 'america', 'united states'] },
  { flag: '🇧🇷', names: ['brasile', 'brazil'] },
  { flag: '🇦🇷', names: ['argentina'] },
  { flag: '🇯🇵', names: ['giappone', 'japan'] },
  { flag: '🇨🇳', names: ['cina', 'china'] },
  { flag: '🇰🇷', names: ['corea del sud', 'corea', 'south korea'] },
  { flag: '🇲🇽', names: ['messico', 'mexico'] },
  { flag: '🇨🇦', names: ['canada'] },
  { flag: '🇦🇺', names: ['australia'] },
  { flag: '🇪🇬', names: ['egitto', 'egypt'] },
  { flag: '🇲🇦', names: ['marocco', 'morocco'] },
  { flag: '🇷🇴', names: ['romania'] },
  { flag: '🇦🇱', names: ['albania'] },
  { flag: '🇬🇷', names: ['grecia', 'greece'] },
  { flag: '🇳🇱', names: ['paesi bassi', 'olanda', 'netherlands'] },
  { flag: '🇧🇪', names: ['belgio', 'belgium'] },
  { flag: '🇨🇭', names: ['svizzera', 'switzerland'] },
  { flag: '🇦🇹', names: ['austria'] },
  { flag: '🇸🇪', names: ['svezia', 'sweden'] },
  { flag: '🇳🇴', names: ['norvegia', 'norway'] },
  { flag: '🇹🇷', names: ['turchia', 'turkey'] },
  { flag: '🇺🇦', names: ['ucraina', 'ukraine'] },
  { flag: '🇵🇱', names: ['polonia', 'poland'] },
  { flag: '🇮🇳', names: ['india'] }
];

const TIMEOUT_MS = 30000; // 30 secondi per indovinare
const games = global.flagGames || (global.flagGames = new Map());

function normalize(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'arrendi' || cmd === 'skipbandiera') {
    const active = games.get(m.chat);
    if (!active) return m.reply('Non c\'è nessuna partita di bandiere attiva in questo gruppo.');
    clearTimeout(active.timer);
    games.delete(m.chat);
    return m.reply(`🏳️ Partita annullata! La risposta corretta era: *${active.answer.toUpperCase()}*.`);
  }

  if (games.has(m.chat)) {
    return m.reply('C\'è già una bandiera da indovinare! Scrivi il nome della nazione o usa `.arrendi`.');
  }

  const pick = FLAGS[Math.floor(Math.random() * FLAGS.length)];
  const answer = pick.names[0];

  const text =
    `🌍 *INDOVINA LA BANDIERA*\n\n` +
    `Che nazione è questa?\n\n` +
    `      ${pick.flag}\n\n` +
    `• *Tempo:* ${TIMEOUT_MS / 1000} secondi\n` +
    `• *Come rispondere:* scrivi il nome della nazione in chat\n` +
    `• *Rinuncia:* \`.arrendi\``;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Gioco Bandiere',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = games.get(m.chat);
    if (!current) return;
    games.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text: `⏰ *TEMPO SCADUTO!*\n\nNessuno ha indovinato la bandiera ${pick.flag}.\nLa risposta corretta era: *${answer.toUpperCase()}*.`
    });
  }, TIMEOUT_MS);

  games.set(m.chat, {
    flag: pick.flag,
    names: pick.names.map(normalize),
    answer,
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = games.get(m.chat);
  if (!active) return;

  const guess = normalize(m.text || m.message?.conversation || m.message?.extendedTextMessage?.text || '');
  if (!guess) return;

  if (!active.names.includes(guess)) return;

  clearTimeout(active.timer);
  games.delete(m.chat);

  const winner = m.sender;
  const msg =
    `🎉 *RISPOSTA ESATTA!*\n\n` +
    `• *Vincitore:* @${winner.split('@')[0]}\n` +
    `• *Bandiera:* ${active.flag}\n` +
    `• *Nazione:* *${active.answer.toUpperCase()}*`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [winner],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Hai indovinato!',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['bandiera', 'arrendi'];
handler.tags = ['giochi'];
handler.command = /^(bandiera|flag|indovinabandiera|arrendi|skipbandiera)$/i;
handler.group = true;

export default handler;