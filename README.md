<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:3da5ff,50:7a7bff,100:b04dff&height=180&section=header&text=VANTAX%20BOT&fontSize=52&fontColor=ffffff&fontAlignY=38&animation=fadeIn" width="100%" alt="Banner Vantax Bot"/>
</p>

<h1 align="center">
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=24&duration=2800&pause=900&color=3DA5FF&center=true&vCenter=true&repeat=true&width=600&height=50&lines=Bot+WhatsApp+modulare;Node.js+%E2%80%A2+Plugin+%E2%80%A2+Multi-Device;Personalizzabile+e+open-source" alt="Vantax Bot — bot WhatsApp modulare"/>
  </a>
</h1>

<p align="center">
  <img src="https://img.shields.io/badge/VANTAX-BOT-3da5ff?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/WhatsApp-Multi--Device-25d366?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  <img src="https://img.shields.io/badge/Plugin-System-7a7bff?style=for-the-badge&logo=puzzle&logoColor=white"/>
</p>

<p align="center">
  <b>Un bot WhatsApp modulare scritto in Node.js.</b><br/>
  <sub>Comandi informativi, strumenti per gruppi, giochi e funzioni di moderazione in un unico progetto.</sub>
</p>

<p align="center">
  <a href="https://github.com/Endy107/vantax-bot">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white"/>
  </a>
</p>

---

## ✨ Panoramica

Vantax Bot è un progetto WhatsApp basato su Node.js e Baileys. Le funzioni sono organizzate in plugin indipendenti, così i comandi possono essere gestiti separatamente dal nucleo del bot.

Il progetto usa un database locale e supporta l'accesso a WhatsApp tramite scansione del QR code oppure codice di abbinamento.

## 🚀 Funzionalità

| Area | Esempi |
|---|---|
| ℹ️ Informazioni | Stato del bot, ping, prestazioni e staff |
| 🛡️ Moderazione | Plugin per link, spam, bot e protezione dei gruppi |
| 👥 Gestione gruppi | Strumenti per amministratori e impostazioni del gruppo |
| 🎮 Intrattenimento | Giochi e comandi fun |
| 👑 Proprietario | Comandi di gestione riservati al proprietario |

Le funzioni disponibili dipendono dai plugin presenti nella cartella `plugins/`.

## 🧩 Struttura dei plugin

I plugin si trovano in `plugins/` e sono file JavaScript indipendenti. Nel repository sono presenti, tra gli altri:

- `INFO-*` — comandi informativi, ping, velocità e staff
- `anti-*` — funzioni di moderazione e protezione
- `fun-*` — comandi di intrattenimento
- `giochi-*` — giochi
- `gp-*` — strumenti per i gruppi
- `owner-*` — comandi riservati al proprietario

## 📋 Requisiti

- Node.js 18 o superiore
- npm
- Un account WhatsApp da collegare al bot

## 🛠️ Installazione

```bash
git clone https://github.com/Endy107/vantax-bot.git
cd vantax-bot
npm install
npm start