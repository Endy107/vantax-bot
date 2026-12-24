// Plugin giochi-trivia.js per Vantax-Bot
const QUESTIONS = [
  {
    category: 'Geografia',
    question: 'Qual è la capitale dell\'Australia?',
    options: { A: 'Sydney', B: 'Melbourne', C: 'Canberra', D: 'Perth' },
    answer: 'C'
  },
  {
    category: 'Scienza',
    question: 'Qual è il simbolo chimico dell\'oro?',
    options: { A: 'Ag', B: 'Au', C: 'Fe', D: 'Go' },
    answer: 'B'
  },
  {
    category: 'Storia',
    question: 'In che anno è caduto il Muro di Berlino?',
    options: { A: '1987', B: '1989', C: '1991', D: '1993' },
    answer: 'B'
  },
  {
    category: 'Informatica',
    question: 'Cosa significa l\'acronimo HTTP?',
    options: {
      A: 'HyperText Transfer Protocol',
      B: 'High Transmission Text Process',
      C: 'Hyperlink Terminal Transfer Path',
      D: 'Host Transfer Type Protocol'
    },
    answer: 'A'
  },
  {
    category: 'Cinema',
    question: 'Chi ha diretto il film "Inception"?',
    options: { A: 'Steven Spielberg', B: 'Quentin Tarantino', C: 'Christopher Nolan', D: 'Ridley Scott' },
    answer: 'C'
  },
  {
    category: 'Spazio',
    question: 'Qual è il pianeta più grande del Sistema Solare?',
    options: { A: 'Saturno', B: 'Nettuno', C: 'Giove', D: 'Urano' },
    answer: 'C'
  },
  {
    category: 'Cultura Generale',
    question: 'Quanti colori ci sono nell\'arcobaleno classico?',
    options: { A: '5', B: '6', C: '7', D: '8' },
    answer: 'C'
  },
  {
    category: 'Sport',
    question: 'Quanti giocatori compongono una squadra di calcio in campo?',
    options: { A: '9', B: '10', C: '11', D: '12' },
    answer: 'C'
  }
];

const TIMEOUT_MS = 30000; // 30 secondi per rispondere
const triviaGames = global.triviaGames || (global.triviaGames = new Map());

function normalize(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const handler = async (m, { conn, command }) => {
  const cmd = command.toLowerCase();

  if (cmd === 'stoptrivia' || cmd === 'skipTrivia'.toLowerCase()) {
    const active = triviaGames.get(m.chat);
    if (!active) {
      return m.reply('Non c\'è nessuna partita di Trivia attiva in questo gruppo.');
    }
    clearTimeout(active.timer);
    triviaGames.delete(m.chat);
    return m.reply(
      `🛑 Trivia annullata! La risposta corretta era *${active.answer}) ${active.options[active.answer]}*.`
    );
  }

  if (triviaGames.has(m.chat)) {
    const active = triviaGames.get(m.chat);
    return m.reply(
      `⚠️ C'è già una domanda attiva (*${active.category}*). Rispondi con **A**, **B**, **C** o **D**, oppure usa \`.stoptrivia\`.`
    );
  }

  const pick = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
  const optionsText = Object.entries(pick.options)
    .map(([key, val]) => `*${key})* ${val}`)
    .join('\n');

  const text =
    `🧠 *TRIVIA — ${pick.category.toUpperCase()}*\n\n` +
    `${pick.question}\n\n` +
    `${optionsText}\n\n` +
    `• *Tempo:* ${TIMEOUT_MS / 1000}s\n` +
    `• *Come giocare:* scrivi la lettera (*A, B, C, D*) o la risposta\n` +
    `• *Annulla:* \`.stoptrivia\``;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Gioco Trivia',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });

  const timer = setTimeout(async () => {
    const current = triviaGames.get(m.chat);
    if (!current) return;
    triviaGames.delete(m.chat);

    await conn.sendMessage(m.chat, {
      text:
        `⏰ *TEMPO SCADUTO!*\n\n` +
        `Nessuno ha indovinato la domanda di *${pick.category}*.\n` +
        `Risposta corretta: *${pick.answer}) ${pick.options[pick.answer]}*.`
    });
  }, TIMEOUT_MS);

  triviaGames.set(m.chat, {
    category: pick.category,
    question: pick.question,
    options: pick.options,
    answer: pick.answer,
    answerLabelNorm: normalize(pick.options[pick.answer]),
    timer
  });
};

handler.before = async function (m, { conn }) {
  if (!m.isGroup || m.key?.fromMe) return;

  const active = triviaGames.get(m.chat);
  if (!active) return;

  const rawText =
    m.text ||
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    '';

  if (!rawText) return;

  const norm = normalize(rawText);
  if (!norm) return;

  const isLetterMatch = norm === active.answer.toLowerCase();
  const isTextMatch = norm === active.answerLabelNorm;

  if (!isLetterMatch && !isTextMatch) return;

  clearTimeout(active.timer);
  triviaGames.delete(m.chat);

  const winner = m.sender;
  const msg =
    `🎉 *RISPOSTA ESATTA!*\n\n` +
    `• *Vincitore:* @${winner.split('@')[0]}\n` +
    `• *Categoria:* ${active.category}\n` +
    `• *Risposta:* *${active.answer}) ${active.options[active.answer]}*`;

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

handler.help = ['trivia', 'stoptrivia'];
handler.tags = ['giochi'];
handler.command = /^(trivia|quiz|stoptrivia|skiptrivia)$/i;
handler.group = true;

export default handler;