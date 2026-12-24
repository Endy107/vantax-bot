// Plugin obbligo o verità.js per Vantax-Bot
const OBBLIGHI = [
  'Manda un vocale di 10 secondi in cui canti il ritornello della tua canzone preferita.',
  'Scrivi "Mi sono appena accorto di avere i calzini spaiati" in un altro gruppo e manda lo screen.',
  'Metti una foto buffa come immagine del profilo per i prossimi 30 minuti.',
  'Descrivi l\'ultimo sogno che ricordi usando solo emoji.',
  'Tagga la persona più simpatica di questo gruppo e fagli un complimento sincero.',
  'Scrivi il prossimo messaggio al contrario (lettera per lettera).',
  'Manda lo screen dell\'ultima ricerca che hai fatto su Google o YouTube.',
  'Fai finta di essere un telecronista e racconta cosa stai facendo in questo momento in un vocale.',
  'Scrivi 3 messaggi di fila senza usare la lettera "a".',
  'Confessa una tua abitudine strana che nessuno in questo gruppo conosce.'
];

const VERITA = [
  'Qual è stata la figura di merda più grande della tua vita?',
  'Qual è l\'ultimo messaggio privato che hai mandato e a chi?',
  'Chi in questo gruppo salveresti per primo in un\'apocalisse zombie?',
  'Hai mai fatto finta di non vedere un messaggio per non rispondere? Di chi?',
  'Qual è il segreto più innocente che non hai mai detto ai tuoi genitori?',
  'Qual è la cosa più imbarazzante che hai nel rullino del telefono?',
  'Se potessi cancellare un ricordo dalla tua memoria, quale sarebbe?',
  'Qual è la tua opinione sincera sulla persona che ha mandato il messaggio prima di te?',
  'Hai mai avuto una cotta per qualcuno che conoscevi solo online?',
  'Qual è la bugia più grande che hai detto quest\'anno?'
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

const handler = async (m, { conn, command }) => {
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    m.sender;

  const cmd = command.toLowerCase();
  let choice = '';

  if (cmd === 'obbligo') {
    choice = 'obbligo';
  } else if (cmd === 'verita' || cmd === 'verità') {
    choice = 'verita';
  } else {
    choice = Math.random() < 0.5 ? 'obbligo' : 'verita';
  }

  const isObbligo = choice === 'obbligo';
  const title = isObbligo ? '🔥 *OBBLIGO*' : '🤫 *VERITÀ*';
  const prompt = isObbligo ? pickRandom(OBBLIGHI) : pickRandom(VERITA);

  const msg =
    `${title}\n\n` +
    `• *Giocatore:* @${target.split('@')[0]}\n` +
    `• *Sfida:* ${prompt}`;

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: [target],
      externalAdReply: {
        title: 'Vantax-Bot',
        body: isObbligo ? 'Modalità Obbligo' : 'Modalità Verità',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['obbligo [@utente]', 'verita [@utente]', 'ov [@utente]'];
handler.tags = ['fun'];
handler.command = /^(obbligo|verit[aà]|ov|obbligooverit[aà])$/i;
handler.group = true;

export default handler;