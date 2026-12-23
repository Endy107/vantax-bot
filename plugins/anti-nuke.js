// Plugin by the punisher
const handler = m => m;

handler.before = async function (m, { conn, participants, isBotAdmin }) {
  if (!m.isGroup) return;
  if (!isBotAdmin) return;

  const chat = global.db.data.chats[m.chat];
  if (!chat?.antinuke) return;

  if (![21, 28, 29, 30].includes(m.messageStubType)) return;

  const sender = m.key?.participant || m.participant || m.sender;
  if (!sender) return;

  const botJid = conn.user.id.split(':')[0] + '@s.whatsapp.net';

  const BOT_OWNERS = global.owner
    .filter(o => o[0])
    .map(o => o[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net');

  const localWhitelist = chat.whitelist || [];

  let ownerGroup = null;
  try {
    const metadata = await conn.groupMetadata(m.chat);
    ownerGroup = metadata.owner || metadata.subjectOwner;
  } catch {
    ownerGroup = null;
  }

  const allowed = [
    botJid,
    ...BOT_OWNERS,
    ...localWhitelist, 
    ownerGroup
  ].filter(Boolean);

  if (allowed.includes(sender)) return;

  if (m.messageStubType === 28) {
    const affected = m.messageStubParameters?.[0];
    if (affected === sender) return;
  }

  const senderData = participants.find(p => p.jid === sender);
  if (!senderData?.admin) return;

  const usersToDemote = participants
    .filter(p => p.admin)
    .map(p => p.jid)
    .filter(jid => jid && !allowed.includes(jid));

  if (!usersToDemote.length && m.messageStubType !== 21) return;

  if (usersToDemote.length) {
    await conn.groupParticipantsUpdate(m.chat, usersToDemote, 'demote');
  }

  await conn.groupSettingUpdate(m.chat, 'announcement');

  const action =
    m.messageStubType === 21 ? 'cambio nome' :
    m.messageStubType === 28 ? 'rimozione membro' :
    m.messageStubType === 29 ? 'promozione admin' :
    'retrocessione admin';

  const text = `🚨 *ANTINUKE ATTIVO*\n\n• *Autore:* @${sender.split('@')[0]}\n• *Azione:* ${action} non autorizzata\n\n*Sanzioni applicate:*\n• Rimozione admin non autorizzati\n• Gruppo impostato in sola lettura\n\n_Proprietari avvisati._`;

  await conn.sendMessage(m.chat, {
    text,
    contextInfo: {
      mentionedJid: [sender, ...usersToDemote, ...BOT_OWNERS].filter(Boolean),
      externalAdReply: {
        title: 'Vantax-Bot',
        body: 'Difesa gruppo attiva',
        thumbnailUrl: 'https://qu.ax/TfUj.jpg',
        sourceUrl: '',
        mediaType: 1,
        renderLargerThumbnail: true
      }
    },
  });
};

export default handler;
