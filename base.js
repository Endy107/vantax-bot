import './config.js';
import * as baileys from '@whiskeysockets/baileys';
import pino from 'pino';
import chalk from 'chalk';
import qrcode from 'qrcode-terminal';
import readline from 'readline';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import handler, { loadPlugins } from './handler.js';

const {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers
} = baileys;
const makeWASocket = baileys.default?.default || baileys.default || baileys.makeWASocket;

const __dirname = dirname(fileURLToPath(import.meta.url));
const SESSION_DIR = join(__dirname, 'sessione');
const logger = pino({ level: 'silent' });

let mode = null;

const ask = (q) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(q, (a) => { rl.close(); res(a.trim()); });
});

const onlyDigits = (s = '') => String(s).replace(/\D/g, '');

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: false,
    browser: Browsers.ubuntu('Chrome'),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    }
  });

  if (!sock.authState.creds.registered) {
    if (!mode) {
      let scelta = '';
      while (!['1', '2'].includes(scelta)) {
        scelta = await ask('Come vuoi collegarti?\n  1) QR code\n  2) Codice con numero\nScelta: ');
      }
      mode = scelta === '1' ? 'qr' : 'code';
    }
    if (mode === 'code') {
      let number = onlyDigits(global.botnumber);
      if (!number) number = onlyDigits(await ask('Numero del bot (con prefisso, es. 39xxxxxxxxxx): '));
      const code = await sock.requestPairingCode(number);
      console.log(chalk.cyan('Codice di collegamento:'), chalk.bold(code.match(/.{1,4}/g)?.join('-') || code));
    }
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr && mode === 'qr') {
      console.log(chalk.cyan('Scansiona il QR da WhatsApp > Dispositivi collegati:'));
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') console.log(chalk.green(`✔ ${global.nomebot} è online`));
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        console.log(chalk.red('Sessione terminata: elimina la cartella "sessione" e riavvia.'));
        process.exit(1);
      }
      console.log(chalk.yellow('Connessione chiusa, riconnessione...'));
      start();
    }
  });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) handler(sock, m).catch((e) => console.log(e));
  });
}

await loadPlugins();
await start();

process.on('unhandledRejection', (e) => console.log(chalk.red('Rifiutata:'), e));
process.on('uncaughtException', (e) => console.log(chalk.red('Eccezione:'), e));
