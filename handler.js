//Plugin by the punisher
import chalk from 'chalk';
import { readdirSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGINS_DIR = join(__dirname, 'plugins');
const PREFIX = /^[.!/#]/;

global.plugins = global.plugins || {};

const onlyDigits = (s = '') => String(s).replace(/\D/g, '');

const inList = (list, jid = '') => {
  const num = onlyDigits(jid.split('@')[0]);
  return list.some((n) => onlyDigits(Array.isArray(n) ? n[0] : n) === num && num);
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
    ''
  );
}

export default async function handler(sock, m) {
  if (!m.message || m.key.fromMe) return;

  const text = getText(m);
  if (!PREFIX.test(text)) return;

  const chat = m.key.remoteJid;
  const sender = m.key.participant || chat;
  const isGroup = chat.endsWith('@g.us');
  const [cmd, ...args] = text.slice(1).trim().split(/\s+/);
  const command = cmd.toLowerCase();

  const ctx = {
    sock, m, chat, sender, command, args,
    text: args.join(' '),
    isGroup,
    isOwner: inList(global.owner, sender),
    isMod: inList(global.mods, sender),
    isPrem: inList(global.prems, sender),
    reply: (t) => sock.sendMessage(chat, { text: t }, { quoted: m })
  };
  ctx.isMod = ctx.isMod || ctx.isOwner;
  ctx.isPrem = ctx.isPrem || ctx.isOwner;

  const plugin = Object.values(global.plugins).find((p) => matches(p, command));
  if (!plugin) return;

  if (plugin.owner && !ctx.isOwner) return ctx.reply('⛔ Solo gli owner possono usare questo comando.');
  if (plugin.mods && !ctx.isMod) return ctx.reply('⛔ Solo i moderatori possono usare questo comando.');
  if (plugin.premium && !ctx.isPrem) return ctx.reply('⛔ Solo gli utenti premium possono usare questo comando.');
  if (plugin.group && !isGroup) return ctx.reply('⛔ Questo comando funziona solo nei gruppi.');
  if (plugin.private && isGroup) return ctx.reply('⛔ Questo comando funziona solo in privato.');

  if (isGroup && (plugin.admin || plugin.botAdmin)) {
    const meta = await sock.groupMetadata(chat);
    const isAdmin = (jid) => meta.participants.some((p) => p.id === jid && p.admin);
    const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    if (plugin.admin && !isAdmin(sender) && !ctx.isOwner) return ctx.reply('⛔ Solo gli admin del gruppo possono usare questo comando.');
    if (plugin.botAdmin && !isAdmin(botJid)) return ctx.reply('⛔ Il bot deve essere admin del gruppo.');
    ctx.groupMetadata = meta;
  }

  try {
    await plugin(ctx);
  } catch (e) {
    console.log(chalk.red('✖ Errore nel comando:'), e);
    ctx.reply('❌ Si è verificato un errore.');
  }
}
