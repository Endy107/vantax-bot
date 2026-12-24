// Plugin antilinkig per Vantax-Bot
const handler = m => m;

const MAX_WARNINGS = 3; 

const igTracker = global.antilinkigTracker || (global.antilinkigTracker = new Map());

const IG_LINK_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am|ig\.me)(?:\/[^\s]*)?/i;

function extractText(m) {
  return [
    m.text,
    m.message?.conversation,
    m.message?.extendedTextMessage?.text,
    m.message?.extendedTextMessage?.matchedText,
    m.message?.extendedTextMessage?.canonicalUrl,
    m.message?.imageMessage?.caption,
    m.message?.videoMessage?.caption,
    m.message?.documentMessage?.caption
  ]
    .filter(Boolean)
    .join(' ');
}

handler.before = async function (m, { conn, participants, isBotAdmin }) {
  if (!m.isGroup) return;
  if (m.key?.fromMe) return;

  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {});
  if (!chat.antilinkig) return;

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

  const content = extractText(m);
  if (!content || !IG_LINK_REGEX.test(content)) return;

  
  if (isBotAdmin) {
    try {
      await conn.sendMessage(m.chat, { delete: m.key });
    } catch {
      
    }
  }

  const key = `${m.chat}:${sender}`;
  const state = igTracker.get(key) || { warnings: 0 };
  state.warnings += 1;
  igTracker.set(key, state);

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
    `📸 *ANTILINK INSTAGRAM ATTIVO*\n\n` +
    `• *Utente:* @${sender.split('@')[0]}\n` +
    `• *Motivo:* link Instagram non autorizzato\n\n` +
    `*Sanzioni applicate:*\n` +
    `${isBotAdmin ? '• Messaggio eliminato\n' : '• Impossibile eliminare (bot non admin)\n'}` +
    `${sanctionText}`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [sender, ...(kicked ? BOT_OWNERS : [])].filter(Boolean),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Protezione antilink Instagram attiva',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  });
};

export default handler;