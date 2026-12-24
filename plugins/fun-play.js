// Plugin fun-play.js per Vantax-Bot
const GAMES = [
  {
    name: 'Dado',
    run: () => {
      const a = Math.floor(Math.random() * 6) + 1;
      const b = Math.floor(Math.random() * 6) + 1;
      return {
        detail: `Tu hai fatto *${a}* | Avversario ha fatto *${b}*`,
        win: a > b ? 'sender' : a < b ? 'target' : 'draw'
      };
    }
  },
  {
    name: 'Sasso, Carta, Forbici',
    run: () => {
      const choices = ['🪨 Sasso', '📄 Carta', '✂️ Forbici'];
      const a = Math.floor(Math.random() * 3);
      const b = Math.floor(Math.random() * 3);
      let win = 'draw';
      if ((a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1)) {
        win = 'sender';
      } else if (a !== b) {
        win = 'target';
      }
      return {
        detail: `Tu: ${choices[a]} | Avversario: ${choices[b]}`,
        win
      };
    }
  },
  {
    name: 'Testa o Croce',
    run: () => {
      const coin = Math.random() < 0.5 ? 'Testa' : 'Croce';
      return {
        detail: `È uscito: *${coin}*`,
        win: coin === 'Testa' ? 'sender' : 'target'
      };
    }
  }
];

const handler = async (m, { conn }) => {
  const sender = m.sender;
  const target =
    m.mentionedJid?.[0] ||
    m.quoted?.sender ||
    null;

  const game = GAMES[Math.floor(Math.random() * GAMES.length)];

  let msg = '';
  let mentions = [sender];

  if (target && target !== sender) {
    mentions.push(target);
    const result = game.run();
    const outcome =
      result.win === 'sender'
        ? `🏆 Vince @${sender.split('@')[0]}!`
        : result.win === 'target'
          ? `🏆 Vince @${target.split('@')[0]}!`
          : `🤝 Pareggio!`;

    msg =
      `🎮 *FUN PLAY — ${game.name.toUpperCase()}*\n\n` +
      `• *Sfidanti:* @${sender.split('@')[0]} vs @${target.split('@')[0]}\n` +
      `• *Risultato:* ${result.detail}\n\n` +
      `${outcome}`;
  } else {
    // Modalità singola: Mini Slot
    const symbols = ['🍒', '🍋', '🍇', '💎', '7️⃣', '🍀'];
    const s1 = symbols[Math.floor(Math.random() * symbols.length)];
    const s2 = symbols[Math.floor(Math.random() * symbols.length)];
    const s3 = symbols[Math.floor(Math.random() * symbols.length)];

    let outcome = 'Peccato, ritenta! 😅';
    if (s1 === s2 && s2 === s3) {
      outcome = '🎉 *JACKPOT!* Hai fatto tris!';
    } else if (s1 === s2 || s2 === s3 || s1 === s3) {
      outcome = '✨ Quasi! Hai preso una coppia!';
    }

    msg =
      `🎰 *FUN PLAY — SLOT MACHINE*\n\n` +
      `• *Giocatore:* @${sender.split('@')[0]}\n` +
      `• *Rulli:* [ ${s1} | ${s2} | ${s3} ]\n\n` +
      `${outcome}`;
  }

  await conn.sendMessage(m.chat, {
    text: msg,
    contextInfo: {
      mentionedJid: mentions,
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Fun Play',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  }, { quoted: m });
};

handler.help = ['play [@utente]', 'gioca [@utente]'];
handler.tags = ['fun'];
handler.command = /^(play|gioca|funplay)$/i;
handler.group = true;

export default handler;