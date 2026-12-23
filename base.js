//main by the punisher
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

const SESSION_DIR = join(dirname(fileURLToPath(import.meta.url)), 'sessione');
const logger = pino({ level: 'silent' });


let mode = null;    
let number = '';



const ask = (question) => new Promise((resolve) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(question, (answer) => {
    rl.close();
    resolve(answer.trim());
  });
});

const onlyDigits = (text = '') => String(text).replace(/\D/g, '');

async function chooseLoginMethod() {
  let choice = '';
  while (!['1', '2'].includes(choice)) {
    choice = await ask('Come vuoi collegarti?\n  1) QR code\n  2) Codice con numero\nScelta: ');
  }
  mode = choice === '1' ? 'qr' : 'code';

  if (mode === 'code') {
    number = onlyDigits(global.botnumber);
    while (!number) {
      number = onlyDigits(await ask('Numero del bot (con prefisso, es. 39xxxxxxxxxx): '));
    }
  }
}



async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

  
  if (!state.creds.registered && !mode) await chooseLoginMethod();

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

  let codeRequested = false;

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    
    if (qr && mode === 'qr') {
      console.log(chalk.cyan('Scansiona il QR da WhatsApp > Dispositivi collegati:'));
      qrcode.generate(qr, { small: true });
    }

    if (qr && mode === 'code' && !codeRequested) {
      codeRequested = true;
      try {
        const code = await sock.requestPairingCode(number);
        console.log(chalk.cyan('Codice di collegamento:'), chalk.bold(code.match(/.{1,4}/g).join('-')));
      } catch (error) {
        console.log(chalk.red('Codice non generato:'), error.message);
      }
    }

    if (connection === 'open') {
      console.log(chalk.green(`✔ ${global.nomebot} è online`));
    }

    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;

      if (status === DisconnectReason.loggedOut) {
        console.log(chalk.red('Sessione terminata: elimina la cartella "sessione" e riavvia.'));
        process.exit(1);
      }

      console.log(chalk.yellow(`Connessione chiusa (${status}), riconnessione...`));
      setTimeout(start, 3000);
    }
  });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const message of messages) {
      handler(sock, message).catch(console.log);
    }
  });
}



process.on('unhandledRejection', (e) => console.log(chalk.red('Rifiutata:'), e));
process.on('uncaughtException', (e) => console.log(chalk.red('Eccezione:'), e));

await loadPlugins();
await start();
await loadPlugins();
await start();

process.on('unhandledRejection', (e) => console.log(chalk.red('Rifiutata:'), e));
process.on('uncaughtException', (e) => console.log(chalk.red('Eccezione:'), e));
