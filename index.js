import { join, dirname } from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import cluster from 'cluster';
import { watchFile, unwatchFile, existsSync } from 'fs';
import { createInterface } from 'readline';
import yargs from 'yargs';
import { execSync } from 'child_process';

process.env.SUPPRESS_BANNER = 'true';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(__dirname);
const { name, author, version } = require(join(__dirname, './package.json'));

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ansi = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

function ensureDependencies() {
  const modulesDir = join(__dirname, 'node_modules');
  if (existsSync(modulesDir)) return;

  console.clear();
  console.log(`${ansi.cyan}${ansi.bold}=== VANTAX BOT · SETUP DIPENDENZE ===${ansi.reset}`);
  console.log(`${ansi.yellow}Cartella node_modules non trovata. Avvio installazione...${ansi.reset}\n`);

  try {
    execSync('npm install', { stdio: 'inherit', cwd: __dirname });
    console.log(`\n${ansi.green}Dipendenze installate correttamente.${ansi.reset}\n`);
  } catch (err) {
    console.error(`\n${ansi.red}Installazione fallita:${ansi.reset}`, err?.message || err);
    process.exit(1);
  }
}

ensureDependencies();

let cfonts;
try {
  cfonts = (await import('cfonts')).default;
} catch {
  execSync('npm install cfonts', { stdio: 'inherit', cwd: __dirname });
  cfonts = (await import('cfonts')).default;
}

async function runTask(label, steps = 16, intervalMs = 45) {
  const spinner = ['|', '/', '-', '\\'];
  for (let i = 0; i <= steps; i++) {
    const pct = Math.round((i / steps) * 100);
    const barLen = 24;
    const filled = Math.round((i / steps) * barLen);
    const bar = '#'.repeat(filled) + '-'.repeat(barLen - filled);
    const frame = spinner[i % spinner.length];
    process.stdout.write(
      `\r${ansi.cyan}[${frame}]${ansi.reset} ${label.padEnd(26)} ${ansi.magenta}[${bar}]${ansi.reset} ${ansi.yellow}${pct}%${ansi.reset}`
    );
    await delay(intervalMs);
  }
  console.log(`\r${ansi.green}[OK]${ansi.reset} ${label.padEnd(26)} ${ansi.dim}completato${ansi.reset}                    `);
}

async function renderBanner() {
  console.clear();
  cfonts.say('VANTAX', {
    font: 'block',
    align: 'center',
    gradient: ['cyan', 'blue', 'magenta'],
    transitionGradient: true,
  });

  console.log(`${ansi.dim}${'─'.repeat(64)}${ansi.reset}`);
  console.log(
    `${ansi.bold}${ansi.cyan}  Vantax Bot${ansi.reset}` +
    `${ansi.dim} · Entrypoint: base.js · v${version || '1.0.0'}${ansi.reset}`
  );
  if (author?.name || typeof author === 'string') {
    const authorName = typeof author === 'string' ? author : author.name;
    console.log(`${ansi.dim}  Package: ${name || 'vantax-bot'} · Autore: ${authorName}${ansi.reset}`);
  }
  console.log(`${ansi.dim}${'─'.repeat(64)}${ansi.reset}\n`);

  await runTask('Verifica ambiente', 12, 35);
  await runTask('Caricamento moduli core', 16, 40);
  await runTask('Preparazione worker', 14, 35);

  console.log(`\n${ansi.green}${ansi.bold}Vantax Bot pronto per l'avvio.${ansi.reset}\n`);
}

let isBooting = false;
let activeChild = null;
let cliBound = false;

const setupCluster = cluster.setupPrimary || cluster.setupMaster;

async function launchBot(entryScript) {
  if (isBooting) return;
  isBooting = true;

  await renderBanner();

  const scriptPath = join(__dirname, entryScript);
  const childArgs = process.argv.slice(2);

  setupCluster({
    exec: scriptPath,
    args: childArgs,
  });

  const spawnWorker = () => {
    const worker = cluster.fork();
    activeChild = worker;

    worker.on('message', (msg) => {
      if (msg === 'reset' || msg?.type === 'reset') {
        console.log(`\n${ansi.yellow}[Vantax] Riavvio di ${entryScript} richiesto...${ansi.reset}\n`);
        unwatchFile(scriptPath);
        worker.removeAllListeners('exit');
        worker.kill();
        isBooting = false;
        launchBot(entryScript);
        return;
      }

      if (msg === 'uptime' || msg?.type === 'uptime') {
        worker.send({ type: 'uptime', value: process.uptime() });
        return;
      }

      console.log(`${ansi.blue}[IPC]${ansi.reset}`, msg);
    });

    worker.on('exit', (code, signal) => {
      activeChild = null;
      isBooting = false;

      console.error(
        `\n${ansi.red}[Vantax] Processo terminato (code=${code ?? 'null'}, signal=${signal ?? 'none'}).${ansi.reset}`
      );

      if (code !== 0) {
        console.log(`${ansi.yellow}[Vantax] In attesa di modifiche su ${entryScript} per il riavvio...${ansi.reset}`);
        unwatchFile(scriptPath);
        watchFile(scriptPath, () => {
          unwatchFile(scriptPath);
          console.log(`${ansi.green}[Vantax] Modifica rilevata, riavvio in corso...${ansi.reset}\n`);
          launchBot(entryScript);
        });
      }
    });
  };

  spawnWorker();

  const parsedOpts = yargs(process.argv.slice(2)).exitProcess(false).parse();
  if (!parsedOpts.test && !cliBound) {
    cliBound = true;
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (activeChild && activeChild.connected) {
        activeChild.send(trimmed);
      } else {
        console.log(`${ansi.yellow}[CLI] Nessun processo attivo a cui inviare: "${trimmed}"${ansi.reset}`);
      }
    });
  }
}

launchBot('base.js');
