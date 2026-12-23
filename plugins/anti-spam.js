// Plugin antispam per Vantax-Bot
const handler = m => m;

const SPAM_WINDOW_MS = 6000;      
const MAX_MESSAGES = 5;           
const MAX_DUPLICATES = 3;         
const MAX_WARNINGS = 3;           

const spamTracker = global.antispamTracker || (global.antispamTracker = new Map());

function extractText(m) {
  return (
    m.text ||
    m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    ''
  )
    .trim()
    .toLowerCase();
}

handler.before = async function (m, { conn, participants, isBotAdmin }) {
  if (!m.isGroup) return;
  if (m.key?.fromMe) return;

  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {});
  if (!chat.antispam) return;

  const sender = m.key?.participant || m.participant || m.sender;
  if (!sender) return;

  const botJid = conn.user?.id ? conn.user.id.split(':')[0] + '@s.whatsapp.net' : null;

  const BOT_OWNERS = (global.owner || [])
    .filter(o => o?.[0])
    .map(o => String(o[0]).replace(/[^0-9]/g, '') + '@s.whatsapp.net');

  const localWhitelist = chat.whitelist || [];

  let ownerGroup = null;
  try {
    const metadata = await conn.groupMetadata(m.chat);
    ownerGroup = metadata.owner || metadata.subjectOwner || null;
  } catch {
    ownerGroup = null;
  }

  const allowed = [
    botJid,
    ...BOT_OWNERS,
    ...localWhitelist,
    ownerGroup
  ].filter(Boolean);

  if (allowed.includes(sender)) return;

  
  const senderData = participants?.find(p => p.jid === sender || p.id === sender);
  if (senderData?.admin) return;

  const now = Date.now();
  const key = `${m.chat}:${sender}`;
  const currentText = extractText(m);

  const state = spamTracker.get(key) || {
    timestamps: [],
    lastText: '',
    dupCount: 0,
    warnings: 0,
    lastActionAt: 0
  };

  
  state.timestamps = state.timestamps.filter(ts => now - ts <= SPAM_WINDOW_MS);
  state.timestamps.push(now);

  if (currentText && currentText === state.lastText) {
    state.dupCount += 1;
  } else {
    state.lastText = currentText;
    state.dupCount = 1;
  }

  const isFlood = state.timestamps.length >= MAX_MESSAGES;
  const isDuplicateSpam = state.dupCount >= MAX_DUPLICATES;

  spamTracker.set(key, state);

  if (!isFlood && !isDuplicateSpam) return;

  
  if (now - state.lastActionAt < 2000) return;
  state.lastActionAt = now;

  
  try {
    await conn.sendMessage(m.chat, { delete: m.key });
  } catch {

  }

  state.warnings += 1;
  state.timestamps = [];
  state.dupCount = 0;

  const reason = isFlood
    ? `flood (${MAX_MESSAGES}+ messaggi in ${SPAM_WINDOW_MS / 1000}s)`
    : `messaggi ripetuti (${MAX_DUPLICATES}+ uguali)`;

  let sanctionText = `• Avviso *${state.warnings}/${MAX_WARNINGS}*`;
  let kicked = false;

  if (isBotAdmin && state.warnings >= MAX_WARNINGS) {
    try {
      await conn.groupParticipantsUpdate(m.chat, [sender], 'remove');
      state.warnings = 0;
      kicked = true;
      sanctionText = '• Utente rimosso dal gruppo';
    } catch {
      sanctionText = '• Tentativo di rimozione fallito';
    }
  } else if (!isBotAdmin && state.warnings >= MAX_WARNINGS) {
    sanctionText = '• Limite raggiunto (bot non admin, impossibile rimuovere)';
  }

  const text =
    `🛡️ *ANTISPAM ATTIVO*\n\n` +
    `• *Utente:* @${sender.split('@')[0]}\n` +
    `• *Motivo:* ${reason}\n\n` +
    `*Sanzioni applicate:*\n` +
    `• Messaggio eliminato\n` +
    `${sanctionText}`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [sender, ...(kicked ? BOT_OWNERS : [])].filter(Boolean),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Protezione antispam attiva',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  });
};

export default handler;