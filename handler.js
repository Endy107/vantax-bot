//handler by the punisher
import chalk from 'chalk';
import { readdirSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import printMessage from './lib/print.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGINS_DIR = join(__dirname, 'plugins');
const PREFIX = /^[.!/#]/;

global.plugins = global.plugins || {};

const onlyDigits = (s = '') => String(s).replace(/\D/g, '');

const decodeSafe = (conn, jid = '') => {
  if (!jid) return '';
  try {
    return typeof conn?.decodeJid === 'function' ? conn.decodeJid(jid) : jid;
  } catch {
    return jid;
  }
};

async function resolveRealJid(conn, rawJid = '', participants = [], msgKey = {}) {
  const decoded = decodeSafe(conn, rawJid);
  if (!decoded) return '';

  if (decoded.endsWith('@s.whatsapp.net') || decoded.endsWith('@c.us')) {
    const num = onlyDigits(decoded.split('@')[0]);
    return num ? `${num}@s.whatsapp.net` : decoded;
  }

  const altCandidates = [
    msgKey?.participantPn,
    msgKey?.remoteJidAlt,
    msgKey?.participantAlt
  ].filter(Boolean);

  for (const cand of altCandidates) {
    const decCand = decodeSafe(conn, cand);
    if (decCand.endsWith('@s.whatsapp.net') || decCand.endsWith('@c.us')) {
      const num = onlyDigits(decCand.split('@')[0]);
      if (num) return `${num}@s.whatsapp.net`;
    }
  }

  if (Array.isArray(participants) && participants.length) {
    const match = participants.find((p) => {
      const ids = [p?.id, p?.jid, p?.lid].map((x) => decodeSafe(conn, x)).filter(Boolean);
      return ids.includes(decoded) || ids.includes(rawJid);
    });
    if (match) {
      const phoneCandidate = match.jid || match.phoneNumber || match.id;
      const decPhone = decodeSafe(conn, phoneCandidate);
      if (decPhone && !decPhone.endsWith('@lid')) {
        const num = onlyDigits(decPhone.split('@')[0]);
        if (num) return `${num}@s.whatsapp.net`;
      }
      if (match.phoneNumber) {
        const num = onlyDigits(match.phoneNumber);
        if (num) return `${num}@s.whatsapp.net`;
      }
    }
  }

  try {
    const lidMapping = conn?.signalRepository?.lidMapping;
    if (lidMapping && typeof lidMapping.getPNForLID === 'function') {
      const pn = await lidMapping.getPNForLID(decoded);
      if (pn) {
        const num = onlyDigits(String(pn).split('@')[0]);
        if (num) return `${num}@s.whatsapp.net`;
      }
    }
  } catch {}

  return decoded;
}

const inList = (list = [], ...candidates) => {
  if (!Array.isArray(list)) return false;
  const candidateNums = new Set(
    candidates
      .filter(Boolean)
      .map((jid) => onlyDigits(String(jid).split('@')[0]))
      .filter(Boolean)
  );
  if (!candidateNums.size) return false;

  return list.some((entry) => {
    const rawNum = Array.isArray(entry) ? entry[0] : entry;
    const ownerNum = onlyDigits(rawNum);
    return Boolean(ownerNum) && candidateNums.has(ownerNum);
  });
};

export async function loadPlugins() {
  if (!existsSync(PLUGINS_DIR)) mkdirSync(PLUGINS_DIR, { recursive: true });
  global.plugins = {};
  for (const f of readdirSync(PLUGINS_DIR).filter((f) => f.endsWith('.js'))) {
    try {
      const mod = await import(`${pathToFileURL(join(PLUGINS_DIR, f)).href}?update=${Date.now()}`);
      if (typeof mod.default === 'function') global.plugins[f] = mod.default;
    } catch (e) {
      console.log(chalk.red(`✖ Errore nel plugin ${f}:`), e.message);
    }
  }
  console.log(chalk.green(`✔ Plugin caricati: ${Object.keys(global.plugins).length}`));
}

function matches(plugin, command) {
  const c = plugin.command;
  if (c instanceof RegExp) return c.test(command);
  if (Array.isArray(c)) return c.includes(command);
  return c === command;
}

function getText(m) {
  const msg = m.message?.ephemeralMessage?.message || m.message || {};
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.buttonsResponseMessage?.selectedButtonId ||
    msg.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  );
}

export async function handler(chatUpdate) {
  const conn = this;
  const m = chatUpdate?.messages ? chatUpdate.messages[chatUpdate.messages.length - 1] : chatUpdate;
  if (!m || !m.message || m.key?.fromMe) return;

  if (global.db && !global.db.data) {
    if (typeof global.loadDatabase === 'function') {
      await global.loadDatabase().catch(() => {});
    }
  }
  if (global.db && typeof global.db.data === 'object' && global.db.data !== null) {
    global.db.data.chats = global.db.data.chats || {};
    global.db.data.users = global.db.data.users || {};
    global.db.data.settings = global.db.data.settings || {};
  }

  const rawChat = m.key?.remoteJid || '';
  const chat = decodeSafe(conn, rawChat);
  const rawSender = m.key?.participant || rawChat;
  const isGroup = chat.endsWith('@g.us');
  const botIdRaw = conn?.user?.id || '';
  const botJid = botIdRaw ? `${onlyDigits(botIdRaw.split(':')[0])}@s.whatsapp.net` : '';
  const botLid = decodeSafe(conn, conn?.user?.lid || '');
  const botLidNum = onlyDigits(botLid.split('@')[0]);
  const botNum = onlyDigits(botJid.split('@')[0]);

  let groupMetadata = {};
  let participants = [];
  let isAdmin = false;
  let isBotAdmin = false;

  if (isGroup) {
    try {
      groupMetadata = (await conn.groupMetadata(chat)) || {};
      participants = Array.isArray(groupMetadata.participants) ? groupMetadata.participants : [];
    } catch {
      groupMetadata = {};
      participants = [];
    }
  }

  const sender = await resolveRealJid(conn, rawSender, participants, m.key);
  const senderNumber = onlyDigits(sender.split('@')[0]);

  if (isGroup && participants.length) {
    const userData = participants.find((p) => {
      const pJid = decodeSafe(conn, p?.id || p?.jid || '');
      const pLid = decodeSafe(conn, p?.lid || '');
      const pNum = onlyDigits((pJid || pLid || '').split('@')[0]);
      return pJid === sender || pLid === rawSender || (senderNumber && pNum === senderNumber);
    });
    const botData = participants.find((p) => {
      const ids = [p?.id, p?.jid, p?.lid].map((x) => decodeSafe(conn, x)).filter(Boolean);
      const nums = [p?.id, p?.jid, p?.lid, p?.phoneNumber]
        .map((x) => onlyDigits(String(x || '').split('@')[0]))
        .filter(Boolean);

      const jidMatch = botJid && ids.includes(botJid);
      const lidMatch = botLid && ids.includes(botLid);
      const numMatch =
        (botNum && nums.includes(botNum)) ||
        (botLidNum && nums.includes(botLidNum));

      return jidMatch || lidMatch || numMatch;
    });
    isAdmin = Boolean(userData?.admin);
    isBotAdmin = Boolean(botData?.admin);
  }

  const rawText = getText(m);
  if (!m.text) m.text = rawText;

  m.chat = chat;
  m.sender = sender;
  m.senderNumber = senderNumber;
  m.isGroup = isGroup;
  m.reply = (t) => conn.sendMessage(chat, { text: t }, { quoted: m });
  m.react = (emoji) => conn.sendMessage(chat, { react: { text: emoji, key: m.key } });

  const isROwner = inList(global.owner, sender, rawSender);
  const isOwner = isROwner;
  const isMod = inList(global.mods, sender, rawSender) || isOwner;
  const isPrem = inList(global.prems, sender, rawSender) || isOwner;

  await printMessage(m, conn).catch(() => {});

  for (const plugin of Object.values(global.plugins)) {
    if (plugin && typeof plugin.before === 'function') {
      try {
        await plugin.before.call(conn, m, {
          conn,
          participants,
          groupMetadata,
          isAdmin,
          isBotAdmin,
          isOwner,
          isROwner,
          isMod,
          isPrem
        });
      } catch (e) {
        console.log(chalk.red('✖ Errore in plugin.before:'), e?.message || e);
      }
    }
  }

  if (!PREFIX.test(rawText)) return;

  const usedPrefix = rawText[0];
  const [cmd, ...args] = rawText.slice(1).trim().split(/\s+/);
  const command = (cmd || '').toLowerCase();
  const text = args.join(' ');

  const plugin = Object.values(global.plugins).find((p) => matches(p, command));
  if (!plugin) return;

  if ((plugin.rowner || plugin.owner) && !isOwner) return m.reply('⛔ Solo gli owner possono usare questo comando.');
  if (plugin.mods && !isMod) return m.reply('⛔ Solo i moderatori possono usare questo comando.');
  if (plugin.premium && !isPrem) return m.reply('⛔ Solo gli utenti premium possono usare questo comando.');
  if (plugin.group && !isGroup) return m.reply('⛔ Questo comando funziona solo nei gruppi.');
  if (plugin.private && isGroup) return m.reply('⛔ Questo comando funziona solo in privato.');
  if (plugin.admin && !isAdmin && !isOwner) return m.reply('⛔ Solo gli admin del gruppo possono usare questo comando.');
  if (plugin.botAdmin && !isBotAdmin) return m.reply('⛔ Il bot deve essere admin del gruppo.');

  try {
    await plugin.call(conn, m, {
      conn,
      sock: conn,
      chat,
      sender,
      senderNumber,
      usedPrefix,
      command,
      args,
      text,
      isGroup,
      groupMetadata,
      participants,
      isAdmin,
      isBotAdmin,
      isOwner,
      isROwner,
      isMod,
      isPrem,
      reply: m.reply
    });
  } catch (e) {
    console.log(chalk.red('✖ Errore nel comando:'), e);
    m.reply('❌ Si è verificato un errore.');
  }
}

export default handler;
