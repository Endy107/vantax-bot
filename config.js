//Plugin by the punisher & Endy
import { watchFile, unwatchFile } from 'fs';
import chalk from 'chalk';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import * as cheerio from 'cheerio';
import fetch from 'node-fetch';
import axios from 'axios';
import moment from 'moment-timezone';

global.botnumber = '5735061109';
global.confirmCode = '';

global.nomebot = '𝗩𝗔𝗡𝗧𝗔𝗫 𝗕𝗢𝗧';
global.packname = '𝗩𝗔𝗡𝗧𝗔𝗫 𝗕𝗢𝗧';
global.author = '𝗩𝗔𝗡𝗧𝗔𝗫 𝗧𝗘𝗔𝗠';
global.vs = '1.2.0';
global.collab = '𝗩𝗔𝗡𝗧𝗔𝗫 𝗧𝗘𝗔𝗠';
global.wm = '𝗩𝗔𝗡𝗧𝗔𝗫';
global.wait = '⏳ 𝐕𝐀𝐍𝐓𝐀𝐗 • 𝐂𝐚𝐫𝐢𝐜𝐚𝐦𝐞𝐧𝐭𝐨...';

// USO CORRETTO: ['NUM ES 39389...', 'NOME', true],
global.owner = [
  ['97577580412', 'Mortex', true],
  ['5735061109', 'Vantax bot', true],
  ['393501989497', 'Endy', true],
  ['79524931364', 'Punisher', true],
  ['56946339726', 'Entor', true],
  ['393513766377', 'Roby', true]
];

global.mods = [];
global.prems = [];

global.multiplier = 69;
global.maxwarn = '4';

const emotttt = {
  exp: '✉️',
  money: '💵',
  potion: '🥤',
  diamond: '💎',
  common: '📦',
  uncommon: '🛍️',
  mythic: '🎁',
  legendary: '🗃️',
  pet: '🐾',
  trash: '🗑',
  armor: '🥼',
  sword: '⚔️',
  wood: '🪵',
  stone: '🪨',
  string: '🕸️',
  iron: '⛓️',
  gold: '🪙',
  emerald: '💚',
  horse: '🐎',
  cat: '🐈',
  dog: '🐕',
  fox: '🦊',
  food: '🥙',
  health: '❤️',
  level: '🧬'
};

global.cheerio = cheerio;
global.fs = fs;
global.fetch = fetch;
global.axios = axios;
global.moment = moment;
global.rpg = {
  emoticon(string) {
    string = string.toLowerCase();

    const results = Object.keys(emotttt).map(v => [v, new RegExp(v, 'gi')]).filter(v => v[1].test(string));
    if (!results.length) return '';
    return emotttt[results[0][0]];
  }
};

const file = fileURLToPath(import.meta.url);
watchFile(file, () => {
  unwatchFile(file);
  console.log(chalk.redBright("🔄 Config aggiornato: 'config.js'"));
  import(`${pathToFileURL(file).href}?update=${Date.now()}`);
});
