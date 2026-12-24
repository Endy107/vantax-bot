// Plugin antiraidlink per Vantax-Bot
const handler = m => m;

const RAID_WINDOW_MS = 10000; 
const RAID_THRESHOLD = 4;     

const raidLinkTracker = global.antiraidlinkTracker || (global.antiraidlinkTracker = new Map());

const ANY_LINK_REGEX = /(?:https?:\/\/|www\.|chat\.whatsapp\.com\/|[a-z0-9-]+\.(?:com|net|org|io|gg|me|tv|xyz|info|biz|co|it|eu|link|app|dev|site|online|store|live|pro|to|ly|gl|be)(?:\/[^\s]*)?)/i;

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
  if (!chat.antiraidlink) return;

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
  if (!content || !ANY_LINK_REGEX.test(content)) return;

  const now = Date.now();
  const state = raidLinkTracker.get(m.chat) || {
    events: [],
    lastLockAt: 0
  };

  /
  state.events = state.events.filter(e => now - e.ts <= RAID_WINDOW_MS);
  state.events.push({ sender, ts: now });
  raidLinkTracker.set(m.chat, state);

  
  if (isBotAdmin) {
    try {
      await conn.sendMessage(m.chat, { delete: m.key });
    } catch {
      
    }
  }

  
  if (state.events.length < RAID_THRESHOLD) return;

  
  if (now - state.lastLockAt < 5000) return;
  state.lastLockAt = now;

  
  const raiders = [...new Set(state.events.map(e => e.sender))].filter(jid => !allowed.includes(jid));
  const linkCount = state.events.length;
  state.events = [];

  let locked = false;
  let removed = false;

  if (isBotAdmin) {
    try {
      await conn.groupSettingUpdate(m.chat, 'announcement');
      locked = true;
    } catch {
      locked = false;
    }

    if (raiders.length) {
      try {
        await conn.groupParticipantsUpdate(m.chat, raiders, 'remove');
        removed = true;
      } catch {
        removed = false;
      }
    }
  }

  const text =
    `🚨 *ANTIRAIDLINK ATTIVO*\n\n` +
    `• *Rilevamento:* ${linkCount} link in${RAID_WINDOW_MS / 1000}s\n` +
    `• *Account coinvolti:* ${raiders.map(j => `@${j.split('@')[0]}`).join(', ')}\n\n` +
    `*Sanzioni applicate:*\n` +
    `${isBotAdmin ? '• Messaggi con link eliminati\n' : '• Impossibile eliminare (bot non admin)\n'}` + `${removed ? '• Partecipanti al raid rimossi\