//handler by the punisher
import chalk from 'chalk';
import { readdirSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGINS_DIR = join(__dirname, 'plugins');
const PREFIX = /^[.!/#]/;

global.plugins = global.plugins || {};

const onlyDigits = (s = '') => String(s).replace(/\D/g, '');

const inList = (list = [], jid = '') => {
  if (!Array.isArray(list)) return false;
  const num = onlyDigits(jid.split('@')[0]);
  return Boolean(num) && list.some((n) => onlyDigits(Array.isArray(n) ? n[0] : n) === num);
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

  const chat = m.key.remoteJid;
  const sender = m.key.participant || chat;
  const isGroup = chat.endsWith('@g.us');
  const botJid = conn.user.id.split(':')[0] + '@s.whatsapp.net';

  m.chat = chat;
  m.sender = sender;
  m.isGroup = isGroup;
  m.reply = (t) => conn.sendMessage(chat, { text: t }, { quoted: m });
  m.react = (emoji) => conn.sendMessage(chat, { react: { text: emoji, key: m.key } });

  let groupMetadata = {};
  let participants = [];
  let isAdmin = false;
  let isBotAdmin = false;

  if (isGroup) {
    try {
      groupMetadata = await conn.groupMetadata(chat);
      participants = groupMetadata.participants || [];
      const userData = participants.find((p) => (p.id || p.jid) === sender);
      const botData = participants.find((p) => (p.id || p.jid) === botJid);
      isAdmin = Boolean(userData?.admin);
      isBotAdmin = Boolean(botData?.admin);
    } catch {}
  }

  const isROwner = inList(global.owner, sender);
  const isOwner = isROwner;
  const isMod = inList(global.mods, sender) || isOwner;
  const isPrem = inList(global.prems, sender) || isOwner;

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
        console.log(chalk.red('✖ Errore in plugin.before:'), e.message);
      }
    }
  }

  const rawText = getText(m);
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

