// Plugin antilink per Vantax-Bot
const handler = m => m;

const ONLY_WHATSAPP_GROUPS = false; 
const MAX_WARNINGS = 3;             

const linkTracker = global.antilinkTracker || (global.antilinkTracker = new Map());

const GROUP_LINK_REGEX = /(?:https?:\/\/)?(?:www\.)?chat\.whatsapp\.com\/(?:invite\/)?[A-Za-z0-9_-]+/i;
const ANY_LINK_REGEX = /(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|io|gg|me|tv|xyz|info|biz|co|it|eu|link|app|dev|site|online|store|live|pro|to|ly|gl|be)(?:\/[^\s]*)?)/i;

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

function getOwnGroupInviteCode(conn, chatId) {
  
  return conn.groupInviteCode?.(chatId).catch(() => null);
}

handler.before = async function (m, { conn, participants, isBotAdmin }) {
  if (!m.isGroup) return;
  if (m.key?.fromMe) return;

  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {});
  if (!chat.antilink) return;

  const sender = m.key?.participant || m.participant || m.sender;
  if (!sender) return;

  const botJid = conn.user?.id ? conn.user.id.split(':')[0] + '@s.whatsapp.net' : null;

  const BOT_OWNERS = (global.owner || [])
    .filter(o =>