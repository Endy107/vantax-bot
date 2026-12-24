// Plugin antibot per Vantax-Bot
const handler = m => m;

const MAX_WARNINGS = 2; 

const botTracker = global.antibotTracker || (global.antibotTracker = new Map());

function isBotMessage(m) {
  const id = m.key?.id || m.id || '';
  if (!id) return false;

  
  
  if (
    (id.startsWith('BAE5') && id.length === 16) ||
    (id.startsWith('3EB0') && (id.length === 12 || id.length === 20 || id.length === 22)) ||
    id.startsWith('B24E') ||
    id.startsWith('EVO') ||
    id.startsWith('WA')
  ) {
    return true;
  }

  return false;
}

handler.before = async function (m, { conn, participants, isBotAdmin }) {
  if (!m.isGroup) return;
  if (m.key?.fromMe) return;

  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {});
  if (!chat.antibot) return;

  
  if (m.messageStubType) return;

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

  if (!isBotMessage(m)) return;

  
  if (isBotAdmin) {
    try {
      await conn.sendMessage(m.chat, { delete: m.key });
    } catch {
      
    }
  }

  const key = `${m.chat}:${sender}`;
  const state = botTracker.get(key) || { warnings: 0 };
  state.warnings += 1;
  botTracker.set(key, state);

  let sanctionText = `• Avviso *${state.warnings}/${MAX_WARNINGS}*`;
  let kicked = false;

  if (isBotAdmin && state.warnings >= MAX_WARNINGS) {
    try {
      await conn.groupParticipantsUpdate(m.chat, [sender], 'remove');
      state.warnings = 0;
      kicked = true;
      sanctionText = '• Bot rimosso dal gruppo';
    } catch {
      sanctionText = '• Tentativo di rimozione fallito';
    }
  } else if (!isBotAdmin && state.warnings >= MAX_WARNINGS) {
    sanctionText = '• Limite raggiunto (bot non admin, impossibile rimuovere)';
  }

  const text =
    `🤖 *ANTIBOT ATTIVO*\n\n` +
    `• *Utente/Bot:* @${sender.split('@')[0]}\n` +
    `• *Motivo:* rilevato messaggio automatizzato (\`${m.key?.id || m.id}\`)\n\n` +
    `*Sanzioni applicate:*\n` +
    `${isBotAdmin ? '• Messaggio eliminato\n' : '• Impossibile eliminare (bot non admin)\n'}` +
    `${sanctionText}`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [sender, ...(kicked ? BOT_OWNERS : [])].filter(Boolean),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Protezione antibot attiva',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    }
  });
};

export default handler;