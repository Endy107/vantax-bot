// Plugin by Endy
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MENU_SECTIONS = [
  {
    title: 'MENU PRINCIPALE',
    video: 'menu-funzioni.mp4',
    images: ['media/1798600567505.jpg'],
    rows: [
      { title: '⚙️ 𝐅𝐮𝐧𝐳𝐢𝐨𝐧𝐢', command: 'funzioni' },
      { title: '🛡️ 𝐌𝐨𝐝𝐞𝐫𝐚𝐭𝐨𝐫𝐢', command: 'mods' },
      { title: '👑 𝐀𝐝𝐦𝐢𝐧', command: 'admin' },
    ],
  },
  {
    title: 'GIOCHI, RPG E AUDIO',
    video: 'menu-giochi.mp4',
    images: ['vantax-games.png', 'pokemon_battle.png'],
    rows: [
      { title: '🎮 𝐆𝐢𝐨𝐜𝐡𝐢', command: 'giochi' },
      { title: '🎰 𝐑𝐏𝐆', command: 'rpg' },
      { title: '🎵 𝐀𝐮𝐝𝐢𝐨', command: 'menuaudio' },
    ],
  },
  {
    title: 'STATS E OWNER',
    video: 'menu-stats.mp4',
    images: ['media/1798600567505.jpg'],
    rows: [
      { title: '📊 𝐒𝐭𝐚𝐭𝐬', command: 'modstats' },
      { title: '🔐 𝐎𝐰𝐧𝐞𝐫', command: 'owner' },
    ],
  },
];

function resolveFirstExistingFile(candidates) {
  for (const filePath of candidates) {
    if (filePath && fs.existsSync(filePath)) {
      return filePath;
    }
  }
  return null;
}

const handler = async (m, { conn, usedPrefix = '.' }) => {
  const botName = global.db?.data?.nomedelbot || '𝐕𝐀𝐍𝐓𝐀𝐗 𝐁𝐎𝐓';
  const botVersion = global.db?.data?.version || '1.5';
  const menuText = `⚡ *${botName}*\n*VERSIONE*: ${botVersion}\n\n🛡️ *Staff & Moderatori:* ${usedPrefix}mods\n\n📂 *Scorri il carosello e scegli una categoria.*`;

  const mediaDir = path.join(__dirname, '..', '..', 'media');
  const iconsDir = path.join(__dirname, '..', '..', 'icone');

  const cards = MENU_SECTIONS.map((section) => {
    const videoPath = resolveFirstExistingFile([
      path.join(mediaDir, `vantax-${section.video}`),
      path.join(mediaDir, section.video),
    ]);

    let mediaPayload = {};
    if (videoPath) {
      mediaPayload = { video: fs.readFileSync(videoPath) };
    } else {
      const imagePath = resolveFirstExistingFile(
        section.images.map((img) => path.join(iconsDir, img))
      );
      if (imagePath) {
        mediaPayload = { image: fs.readFileSync(imagePath) };
      }
    }

    return {
      ...mediaPayload,
      title: `${section.title} • VANTAX`,
      text: section.rows.map(({ title, command }) => `${title}\n${usedPrefix}${command}`).join('\n\n'),
      footer: botName,
      buttons: section.rows.map(({ title, command }) => ({
        buttonId: `${usedPrefix}${command}`,
        buttonText: { displayText: title },
        type: 1,
      })),
    };
  });

  const textFallback = `${menuText}\n\n${MENU_SECTIONS.map(({ title, rows }) =>
    `📂 *${title}*\n${rows.map(({ title: rowTitle, command }) => `• ${rowTitle}: ${usedPrefix}${command}`).join('\n')}`
  ).join('\n\n')}`;

  try {
    return await conn.sendMessage(m.chat, {
      text: menuText,
      footer: botName,
      cards,
    }, { quoted: m });
  } catch (error) {
    console.warn(`[VANTAX MENU] Carosello non inviato: ${error.message}`);
    return conn.sendMessage(m.chat, { text: textFallback }, { quoted: m });
  }
};

handler.help = ['menu'];
handler.tags = ['menu'];
handler.command = /^(menu|comandi|commands|help|vantaxmenu)$/i;

export default handler;
