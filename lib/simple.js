import path from 'path';
import fs from 'fs';
import util from 'util';
import chalk from 'chalk';
import fetch from 'node-fetch';
import PhoneNumber from 'awesome-phonenumber';
import { fileTypeFromBuffer } from 'file-type';
import { fileURLToPath } from 'url';
import { EventEmitter } from 'events';
import { toAudio } from './converter.js';

const {
  makeWASocket: createWASocket,
  proto,
  downloadContentFromMessage,
  jidDecode,
  jidNormalizedUser,
  areJidsSameUser,
  generateWAMessage,
  generateForwardMessageContent,
  generateWAMessageFromContent,
  WAMessageStubType,
  extractMessageContent,
  WA_DEFAULT_EPHEMERAL,
  prepareWAMessageMedia
} = await import('@whiskeysockets/baileys');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AFK_FILE = path.join(__dirname, '..', 'data', 'afk.json');
const AFK_NOTICE = Symbol('afkNotice');
const nullish = value => value == null;
const messageType = message => {
  const keys = Object.keys(message || {});
  return keys.find(key => !['senderKeyDistributionMessage', 'messageContextInfo'].includes(key)) || keys.at(-1);
};

function normalizeJid(jid, conn) {
  return jid ? jidNormalizedUser(conn.decodeJid(jid)) : null;
}

function readAfk() {
  try {
    return JSON.parse(fs.readFileSync(AFK_FILE, 'utf8')) || {};
  } catch {
    return {};
  }
}

function mentionsOf(message) {
  return [...new Set([
    ...(message?.mentions || []),
    ...(message?.contextInfo?.mentionedJid || [])
  ].filter(Boolean))];
}

function buttonsOf(buttons = [], copy, urls = [], lists = []) {
  return [
    ...buttons.map(([label, id]) => ({
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: label, id })
    })),
    ...(copy ? [{
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({ display_text: 'Copy', copy_code: copy })
    }] : []),
    ...urls.map(([label, url]) => ({
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({ display_text: label, url, merchant_url: url })
    })),
    ...lists.map(([title, sections]) => ({
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title, sections })
    }))
  ];
}

function logger() {
  const write = (label, color, args) => console.log(
    label,
    `[${new Date().toUTCString()}]:`,
    color(util.format(...args))
  );

  return {
    info: (...args) => write(chalk.bold.bgRgb(51, 204, 51)('INFO '), chalk.cyan, args),
    error: (...args) => write(chalk.bold.bgRgb(247, 38, 33)('ERROR '), chalk.rgb(255, 38, 0), args),
    warn: (...args) => write(chalk.bold.bgRgb(255, 153, 0)('WARNING '), chalk.redBright, args),
    trace: (...args) => write(chalk.grey('TRACE '), chalk.white, args),
    debug: (...args) => write(chalk.bold.bgRgb(66, 167, 245)('DEBUG '), chalk.white, args)
  };
}

function installAfkFilter(conn) {
  if (conn.__afkFilter || typeof conn.sendMessage !== 'function') return;

  const send = conn.sendMessage.bind(conn);
  conn.sendMessage = async (jid, message, options) => {
    if (!jid?.endsWith?.('@g.us') || !message || message[AFK_NOTICE]) {
      return send(jid, message, options);
    }

    const afk = new Set(
      Object.entries(readAfk())
        .filter(([, data]) => !data?.onlyGroup || data.onlyGroup === jid)
        .map(([user]) => normalizeJid(user, conn))
        .filter(Boolean)
    );

    const skipped = [];
    const keep = user => {
      const normalized = normalizeJid(user, conn);
      if (normalized && afk.has(normalized)) {
        skipped.push(user);
        return false;
      }
      return true;
    };

    if (Array.isArray(message.mentions)) message.mentions = message.mentions.filter(keep);
    if (Array.isArray(message.contextInfo?.mentionedJid)) {
      message.contextInfo = {
        ...message.contextInfo,
        mentionedJid: message.contextInfo.mentionedJid.filter(keep)
      };
    }

    const result = await send(jid, message, options);
    if (skipped.length) {
      const names = await Promise.all([...new Set(skipped)].map(async user => {
        try {
          return `• ${await conn.getName(user) || user.split('@')[0]}`;
        } catch {
          return `• ${user.split('@')[0]}`;
        }
      }));

      await send(jid, {
        [AFK_NOTICE]: true,
        text: `🚫 *Menzioni omesse perché AFK:*\n${names.join('\n')}`
      }, options);
    }

    return result;
  };

  conn.__afkFilter = true;
}

export function makeWASocket(connectionOptions, options = {}) {
  const conn = createWASocket(connectionOptions);
  if (!conn.ev) conn.ev = new EventEmitter();

  Object.assign(conn, { chats: { ...(options.chats || {}) } });

  Object.defineProperties(conn, {
    decodeJid: {
      value(jid) {
        return typeof jid === 'string' ? jid.decodeJid() : jid || null;
      }
    },
    logger: { get: logger, enumerable: true },
    getFile: {
      async value(input, save = false) {
        let response;
        let filename;
        let data;

        if (Buffer.isBuffer(input)) data = input;
        else if (input instanceof ArrayBuffer) data = input.toBuffer();
        else if (typeof input === 'string' && /^data:.*?\/.*?;base64,/i.test(input)) {
          data = Buffer.from(input.split(',')[1], 'base64');
        } else if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
          response = await fetch(input);
          data = Buffer.from(await response.arrayBuffer());
        } else if (typeof input === 'string') {
          try {
            await fs.promises.access(input);
            filename = input;
            data = await fs.promises.readFile(input);
          } catch {
            data = Buffer.from(input);
          }
        } else data = Buffer.alloc(0);

        if (!Buffer.isBuffer(data)) throw new TypeError('Result is not a buffer');

        const type = await fileTypeFromBuffer(data) || {
          mime: 'application/octet-stream',
          ext: 'bin'
        };

        if (data.length && save && !filename) {
          filename = path.join(__dirname, '..', 'temp', `${Date.now()}.${type.ext}`);
          await fs.promises.writeFile(filename, data);
        }

        return {
          response,
          filename,
          ...type,
          data,
          deleteFile: () => filename && fs.promises.unlink(filename)
        };
      },
      enumerable: true
    },
    parseMention: {
      value: (text = '') => [...text.matchAll(/@([0-9]{5,16}|0)/g)]
        .map(([, number]) => `${number}@s.whatsapp.net`),
      enumerable: true
    },
    reply: {
      value(jid, text = '', quoted, sendOptions) {
        return Buffer.isBuffer(text)
          ? conn.sendFile(jid, text, 'file', '', quoted, false, sendOptions)
          : conn.sendMessage(jid, { ...sendOptions, text }, { quoted, ...sendOptions });
      }
    },
    waitEvent: {
      value(event, predicate = () => true, maxTries = 25) {
        return new Promise((resolve, reject) => {
          let tries = 0;
          const listener = (...args) => {
            if (++tries > maxTries) {
              conn.ev.off(event, listener);
              reject(new Error('Max tries reached'));
            } else if (predicate(...args)) {
              conn.ev.off(event, listener);
              resolve(...args);
            }
          };
          conn.ev.on(event, listener);
        });
      }
    },
    downloadM: {
      async value(message, type, save) {
        if (!message?.url && !message?.directPath) return Buffer.alloc(0);
        const stream = await downloadContentFromMessage(message, type);
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const buffer = Buffer.concat(chunks);
        if (!save) return buffer;
        return (await conn.getFile(buffer, true)).filename || buffer;
      }
    },
    sendFile: {
      async value(jid, input, filename = '', caption = '', quoted, ptt = false, sendOptions = {}) {
        const file = await conn.getFile(input, true);
        let { data, mime, ext } = file;
        let filePath = file.filename;
        let type = 'document';
        let mimetype = sendOptions.mimetype || mime;

        if (/webp/.test(mime) || (/image/.test(mime) && sendOptions.asSticker)) type = 'sticker';
        else if (/image/.test(mime)) type = 'image';
        else if (/video/.test(mime)) type = 'video';
        else if (/audio/.test(mime)) {
          const converted = await toAudio(data, ext);
          data = converted.data;
          filePath = converted.filename;
          type = 'audio';
          mimetype = sendOptions.mimetype || 'audio/mpeg; codecs=opus';
        }

        const { asSticker, asLocation, asVideo, asDocument, asImage, ...extra } = sendOptions;
        if (asDocument) type = 'document';

        const message = {
          ...extra,
          caption,
          ptt,
          [type]: { url: filePath },
          mimetype,
          fileName: filename || path.basename(filePath || 'file')
        };

        try {
          return await conn.sendMessage(jid, message, { quoted, ...extra });
        } catch {
          return conn.sendMessage(jid, { ...message, [type]: data }, { quoted, ...extra });
        }
      },
      enumerable: true
    },
    sendContact: {
      async value(jid, contacts, quoted, extra = {}) {
        if (typeof contacts[0] === 'string') contacts = [contacts];

        const entries = await Promise.all(contacts.map(async ([number, name]) => {
          const digits = number.replace(/\D/g, '');
          const contactJid = `${digits}@s.whatsapp.net`;
          const business = await conn.getBusinessProfile(contactJid).catch(() => null);
          const international = PhoneNumber(`+${digits}`).getNumber('international');

          return {
            displayName: name,
            vcard: [
              'BEGIN:VCARD',
              'VERSION:3.0',
              `N:;${name.replace(/\n/g, '\\n')};;;`,
              `FN:${name.replace(/\n/g, '\\n')}`,
              `TEL;type=CELL;type=VOICE;waid=${digits}:${international}`,
              business?.description ? `X-WA-BIZ-DESCRIPTION:${business.description}` : '',
              'END:VCARD'
            ].filter(Boolean).join('\n')
          };
        }));

        return conn.sendMessage(jid, {
          ...extra,
          contacts: {
            displayName: entries.length > 1 ? `${entries.length} contatti` : entries[0]?.displayName,
            contacts: entries
          }
        }, { quoted, ...extra });
      },
      enumerable: true
    },
    sendButton: {
      async value(jid, text = '', footer = '', media, buttons = [], copy, urls = [], lists = [], quoted, extra = {}) {
        let imageMessage;
        let videoMessage;

        if (media) {
          const file = await conn.getFile(media);
          if (file.mime.startsWith('image/')) {
            imageMessage = (await prepareWAMessageMedia(
              { image: file.data },
              { upload: conn.waUploadToServer }
            )).imageMessage;
          } else if (file.mime.startsWith('video/')) {
            videoMessage = (await prepareWAMessageMedia(
              { video: file.data },
              { upload: conn.waUploadToServer }
            )).videoMessage;
          }
        }

        if (buttons.length && !copy && !urls.length && !lists.length) {
          const hasMedia = imageMessage || videoMessage;
          return conn.sendMessage(jid, {
            text: hasMedia ? undefined : text,
            caption: hasMedia ? text : undefined,
            footer,
            buttons: buttons.map(([label, id]) => ({
              buttonId: id,
              buttonText: { displayText: label },
              type: 1
            })),
            headerType: hasMedia ? 4 : 1,
            ...(imageMessage ? { image: imageMessage } : {}),
            ...(videoMessage ? { video: videoMessage } : {}),
            ...extra
          }, { quoted });
        }

        const content = {
          body: { text },
          footer: { text: footer },
          header: {
            hasMediaAttachment: !!(imageMessage || videoMessage),
            imageMessage: imageMessage || null,
            videoMessage: videoMessage || null
          },
          nativeFlowMessage: {
            buttons: buttonsOf(buttons, copy, urls, lists),
            messageParamsJson: ''
          }
        };

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: { message: { interactiveMessage: content } }
        }, { userJid: conn.user.jid, quoted });

        return conn.relayMessage(jid, message.message, {
          messageId: message.key.id,
          ...extra
        });
      },
      enumerable: true
    },
    sendButton2: {
      value: (...args) => conn.sendButton(...args),
      enumerable: true
    },
    sendNCarousel: {
      value: (...args) => conn.sendButton(...args),
      enumerable: true
    },
    sendCarousel: {
      async value(jid, text = '', footer = '', cards = [], quoted, extra = {}) {
        if (cards.length < 2) {
          if (cards[0]) return conn.sendButton(jid, ...cards[0], quoted, extra);
          return null;
        }

        const prepared = await Promise.all(cards.map(async ([cardText = '', cardFooter = '', media, buttons = [], copy, urls = [], lists = []]) => {
          let imageMessage;
          let videoMessage;

          if (media) {
            const file = await conn.getFile(media);
            if (file.mime.startsWith('image/')) {
              imageMessage = (await prepareWAMessageMedia(
                { image: file.data },
                { upload: conn.waUploadToServer, ...extra }
              )).imageMessage;
            } else if (file.mime.startsWith('video/')) {
              videoMessage = (await prepareWAMessageMedia(
                { video: file.data },
                { upload: conn.waUploadToServer, ...extra }
              )).videoMessage;
            }
          }

          return proto.Message.InteractiveMessage.fromObject({
            body: { text: cardFooter },
            footer: { text: '' },
            header: {
              title: cardText,
              subtitle: '',
              hasMediaAttachment: !!(imageMessage || videoMessage),
              imageMessage: imageMessage || null,
              videoMessage: videoMessage || null
            },
            nativeFlowMessage: {
              buttons: buttonsOf(buttons, copy, urls, lists)
            }
          });
        }));

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              messageContextInfo: {
                deviceListMetadata: {},
                deviceListMetadataVersion: 2
              },
              interactiveMessage: {
                body: { text },
                footer: { text: footer },
                header: { title: text, subtitle: text, hasMediaAttachment: false },
                carouselMessage: { cards: prepared }
              }
            }
          }
        }, {
          userJid: conn.user.jid,
          quoted,
          upload: conn.waUploadToServer,
          ephemeralExpiration: WA_DEFAULT_EPHEMERAL
        });

        return conn.relayMessage(jid, message.message, { messageId: message.key.id });
      },
      enumerable: true
    },
    sendAlbumMessage: {
      async value(jid, medias, caption = '', quoted = null) {
        const album = generateWAMessageFromContent(jid, {
          albumMessage: {
            expectedImageCount: medias.filter(media => media.type === 'image').length,
            expectedVideoCount: medias.filter(media => media.type === 'video').length
          }
        }, { quoted });

        await conn.relayMessage(jid, album.message, { messageId: album.key.id });

        for (const [index, media] of medias.entries()) {
          const message = await generateWAMessage(jid, {
            [media.type]: media.data,
            ...(index === 0 ? { caption } : {})
          }, { upload: conn.waUploadToServer });

          message.message.messageContextInfo = {
            messageAssociation: {
              associationType: 1,
              parentMessageKey: album.key
            }
          };

          await conn.relayMessage(jid, message.message, { messageId: message.key.id });
        }

        return album;
      },
      enumerable: true
    },
    sendList: {
      async value(jid, placeholder, caption, title, imageUrl, sections, quoted, extra = {}) {
        let imageMessage;

        if (imageUrl) {
          const response = await fetch(imageUrl);
          const data = Buffer.from(await response.arrayBuffer());
          const type = await fileTypeFromBuffer(data);

          if (type?.mime.startsWith('image/')) {
            imageMessage = (await prepareWAMessageMedia(
              { image: data },
              { upload: conn.waUploadToServer }
            )).imageMessage;
          }
        }

        const rows = sections.map(section => ({
          title: section.title || 'Section',
          rows: section.rows.map(row => ({
            rowId: row.id || row.rowId,
            title: `${row.header ? `${row.header} ` : ''}${row.title}`,
            description: row.description
          }))
        }));

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                body: { text: caption },
                footer: { text: placeholder },
                header: { hasMediaAttachment: !!imageMessage, imageMessage: imageMessage || null },
                nativeFlowMessage: {
                  buttons: [{
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: title || 'Seleziona',
                      sections: rows
                    })
                  }]
                }
              }
            }
          }
        }, { userJid: conn.user.jid, quoted });

        return conn.relayMessage(jid, message.message, {
          messageId: message.key.id,
          ...extra
        });
      },
      enumerable: true
    },
    sendPoll: {
      value(jid, name = '', choices = [], extra = {}) {
        if (typeof choices[0] === 'string') choices = [choices];
        return conn.relayMessage(jid, {
          pollCreationMessage: {
            name,
            options: choices.map(choice => ({ optionName: choice[0] || '' })),
            selectableOptionsCount: 1
          }
        }, extra);
      },
      enumerable: true
    },
    sendHydrated: {
      async value(jid, text = '', footer = '', media, url, urlText, call, callText, buttons = [], quoted, extra = {}) {
        const templateButtons = [];
        const addButtons = (values, labels, key, labelKey) => {
          if (!values && !labels) return;
          values = Array.isArray(values) ? values : [values];
          labels = Array.isArray(labels) ? labels : [labels];

          values.forEach((value, index) => {
            templateButtons.push({
              index: templateButtons.length + 1,
              [key]: {
                [labelKey]: labels[index] || value || '',
                [key === 'urlButton' ? 'url' : 'phoneNumber']: value || labels[index] || ''
              }
            });
          });
        };

        addButtons(url, urlText, 'urlButton', 'displayText');
        addButtons(call, callText, 'callButton', 'displayText');

        if (buttons.length) {
          if (typeof buttons[0] === 'string') buttons = [buttons];
          buttons.forEach(([label, id]) => templateButtons.push({
            index: templateButtons.length + 1,
            quickReplyButton: {
              displayText: label || id || '',
              id: id || label || ''
            }
          }));
        }

        const message = {
          ...extra,
          [media ? 'caption' : 'text']: text,
          footer,
          templateButtons
        };

        if (media) {
          const file = await conn.getFile(media);
          message[/video/.test(file.mime) ? 'video' : /image/.test(file.mime) ? 'image' : 'document'] = file.data;
        }

        return conn.sendMessage(jid, message, {
          quoted,
          upload: conn.waUploadToServer,
          ...extra
        });
      },
      enumerable: true
    },
    sendHydrated2: {
      value: (...args) => conn.sendHydrated(...args),
      enumerable: true
    },
    sendNyanCat: {
      async value(jid, text = '', buffer, title, body, url, quoted) {
        if (buffer) buffer = (await conn.getFile(buffer)).data;

        const message = generateWAMessageFromContent(jid, {
          extendedTextMessage: {
            text,
            contextInfo: {
              externalAdReply: { title, body, thumbnail: buffer, sourceUrl: url },
              mentionedJid: conn.parseMention(text)
            }
          }
        }, { quoted });

        return conn.relayMessage(jid, message.message, { messageId: message.key.id });
      },
      enumerable: true
    },
    sendPayment: {
      value(jid, amount, text) {
        return conn.relayMessage(jid, {
          requestPaymentMessage: {
            currencyCodeIso4217: 'PEN',
            amount1000: amount,
            requestFrom: null,
            noteMessage: {
              extendedTextMessage: {
                text,
                contextInfo: { mentionedJid: conn.parseMention(text) }
              }
            }
          }
        }, {});
      },
      enumerable: true
    },
    relayWAMessage: {
      async value(message) {
        await conn.sendPresenceUpdate(
          message.message?.audioMessage ? 'recording' : 'composing',
          message.key.remoteJid
        );

        const result = await conn.relayMessage(
          message.key.remoteJid,
          message.message,
          { messageId: message.key.id }
        );

        conn.ev.emit('messages.upsert', { messages: [message], type: 'append' });
        return result;
      },
      enumerable: true
    },
    cMod: {
      value(jid, message, text = '', sender = conn.user.jid, extra = {}) {
        const copy = message.toJSON();
        delete copy.message.messageContextInfo;
        delete copy.message.senderKeyDistributionMessage;

        const type = messageType(copy.message);
        const content = copy.message[type];

        if (typeof content === 'string') copy.message[type] = text || content;
        else {
          if (content.caption) content.caption = text || content.caption;
          else if (content.text) content.text = text || content.text;

          copy.message[type] = {
            ...content,
            ...extra,
            contextInfo: {
              ...(content.contextInfo || {}),
              mentionedJid: extra.mentions || content.contextInfo?.mentionedJid || []
            }
          };
        }

        if (copy.participant) copy.participant = sender || copy.participant;
        if (copy.key.participant) copy.key.participant = sender || copy.key.participant;

        copy.key.remoteJid = jid;
        copy.key.fromMe = areJidsSameUser(sender, conn.user.id);
        return proto.WebMessageInfo.fromObject(copy);
      },
      enumerable: true
    },
    copyNForward: {
      async value(jid, message, score = true, extra = {}) {
        const type = messageType(message.message);
        let content = generateForwardMessageContent(message, !!score);
        const forwardedType = messageType(content);

        if (typeof score === 'number' && score > 1) {
          content[forwardedType].contextInfo.forwardingScore += score;
        }

        content[forwardedType].contextInfo = {
          ...(message.message[type].contextInfo || {}),
          ...(content[forwardedType].contextInfo || {})
        };

        const forwarded = generateWAMessageFromContent(jid, content, {
          ...extra,
          userJid: conn.user.jid
        });

        await conn.relayMessage(jid, forwarded.message, {
          messageId: forwarded.key.id
        });

        return forwarded;
      },
      enumerable: true
    },
    fakeReply: {
      value(jid, text = '', fakeJid = conn.user.jid, fakeText = '', groupJid, extra) {
        return conn.reply(jid, text, {
          key: {
            fromMe: areJidsSameUser(fakeJid, conn.user.id),
            participant: fakeJid,
            ...(groupJid ? { remoteJid: groupJid } : {})
          },
          message: { conversation: fakeText },
          ...extra
        });
      },
      enumerable: true
    },
    getName: {
      async value(jid = '', withoutContact = false) {
        jid = conn.decodeJid(jid);
        if (jid?.endsWith('@g.us')) {
          const group = conn.chats[jid] || await conn.groupMetadata(jid) || {};
          return group.name || group.subject || jid;
        }

        const contact = jid === '0@s.whatsapp.net'
          ? { vname: 'WhatsApp' }
          : areJidsSameUser(jid, conn.user.id)
            ? conn.user
            : conn.chats[jid] || {};

        return (withoutContact ? '' : contact.name)
          || contact.subject
          || contact.vname
          || contact.notify
          || contact.verifiedName
          || PhoneNumber(`+${jid.split('@')[0]}`).getNumber('international')
          || jid;
      },
      enumerable: true
    },
    loadMessage: {
      value(id) {
        for (const chat of Object.values(conn.chats)) {
          const messages = chat.messages || {};
          const found = Object.values(messages).find(message => message.key?.id === id);
          if (found) return found;
        }
      },
      enumerable: true
    },
    sendGroupV4Invite: {
      async value(jid, participant, inviteCode, expiration, groupName = 'unknown subject', caption = 'Invitation to join my WhatsApp group', jpegThumbnail, extra = {}) {
        const message = generateWAMessageFromContent(participant, {
          groupInviteMessage: {
            inviteCode,
            inviteExpiration: Number(expiration) || Date.now() + 3 * 86400000,
            groupJid: jid,
            groupName: groupName || await conn.getName(jid),
            jpegThumbnail: Buffer.isBuffer(jpegThumbnail) ? jpegThumbnail : null,
            caption
          }
        }, extra);

        await conn.relayMessage(participant, message.message, {
          messageId: message.key.id
        });

        return message;
      },
      enumerable: true
    },
    processMessageStubType: {
      async value(message) {
        if (!message.messageStubType) return;

        const chat = conn.decodeJid(
          message.key.remoteJid
          || message.message?.senderKeyDistributionMessage?.groupId
          || ''
        );

        if (!chat || chat === 'status@broadcast') return;

        const params = message.messageStubParameters || [];
        if (message.messageStubType === WAMessageStubType.REVOKE) {
          conn.ev.emit('groups.update', [{ id: chat, revoke: params[0] }]);
        } else if (message.messageStubType === WAMessageStubType.GROUP_CHANGE_ICON) {
          conn.ev.emit('groups.update', [{ id: chat, icon: params[0] }]);
        }

        if (!chat.endsWith('@g.us')) return;

        const metadata = await conn.groupMetadata(chat).catch(() => null);
        if (metadata) {
          conn.chats[chat] = {
            ...conn.chats[chat],
            id: chat,
            isChats: true,
            subject: metadata.subject,
            metadata
          };
        }
      },
      enumerable: true
    },
    insertAllGroup: {
      async value() {
        const groups = await conn.groupFetchAllParticipating().catch(() => ({}));
        for (const [jid, group] of Object.entries(groups)) {
          conn.chats[jid] = {
            ...conn.chats[jid],
            id: jid,
            subject: group.subject,
            metadata: group,
            isChats: true
          };
        }
        return conn.chats;
      },
      enumerable: true
    },
    pushMessage: {
      async value(messages) {
        for (const message of Array.isArray(messages) ? messages : [messages]) {
          if (!message) continue;

          try {
            if (message.messageStubType && message.messageStubType !== WAMessageStubType.CIPHERTEXT) {
              await conn.processMessageStubType(message);
            }

            const chat = conn.decodeJid(message.key?.remoteJid || '');
            if (!chat || chat === 'status@broadcast') continue;

            const group = chat.endsWith('@g.us');
            conn.chats[chat] ||= { id: chat, isChats: true };
            const chatInfo = conn.chats[chat];
            chatInfo.isChats = true;
            if (!chatInfo.messages) chatInfo.messages = {};

            if (group && (!chatInfo.subject || !chatInfo.metadata)) {
              const metadata = await conn.groupMetadata(chat).catch(() => ({}));
              chatInfo.subject ||= metadata.subject || '';
              chatInfo.metadata ||= metadata;
            }

            const sender = conn.decodeJid(
              message.key?.fromMe && conn.user.id
              || message.participant
              || message.key?.participant
              || chat
            );

            if (!group && !chatInfo.name) chatInfo.name = message.pushName || '';
            if (!message.key?.fromMe && message.message) {
              delete message.message.messageContextInfo;
              delete message.message.senderKeyDistributionMessage;
              chatInfo.messages[message.key.id] = message;
            }
          } catch (error) {
            console.error(error);
          }
        }
      },
      enumerable: true
    },
    serializeM: {
      value: message => smsg(conn, message),
      enumerable: true
    }
  });

  if (conn.user?.id) conn.user.jid = conn.decodeJid(conn.user.id);

  if (typeof conn.chatRead !== 'function') {
    conn.chatRead = (jid, participant = conn.user.jid, id) =>
      conn.sendReadReceipt(jid, participant, [id]);
  }

  if (typeof conn.setStatus !== 'function') {
    conn.setStatus = status => conn.query({
      tag: 'iq',
      attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'status' },
      content: [{ tag: 'status', attrs: {}, content: Buffer.from(status) }]
    });
  }

  installAfkFilter(conn);
  return conn;
}

export function smsg(conn, message) {
  if (!message) return message;

  if (proto?.WebMessageInfo?.fromObject) {
    message = proto.WebMessageInfo.fromObject(message);
  }

  message.conn = conn;

  const remoteJid = normalizeJid(message.key?.remoteJid, conn);
  const sender = normalizeJid(
    message.key?.fromMe && conn.user?.id
      || message.key?.participant
      || message.participant
      || remoteJid,
    conn
  );

  Object.assign(message, {
    from: remoteJid,
    chat: remoteJid,
    id: message.key?.id,
    isGroup: remoteJid?.endsWith('@g.us') || false,
    sender
  });

  const type = messageType(message.message);
  const content = message.message?.[type];

  Object.defineProperties(message, {
    mtype: { value: type, configurable: true },
    msg: { value: content, configurable: true },
    text: {
      get() {
        return content?.text
          || content?.conversation
          || content?.caption
          || content?.contentText
          || content?.selectedDisplayText
          || '';
      },
      configurable: true
    },
    mentionedJid: {
      get: () => content?.contextInfo?.mentionedJid || [],
      configurable: true
    },
    mediaMessage: {
      get() {
        const extracted = extractMessageContent(message.message);
        const mediaType = messageType(extracted);
        return /^(image|video|audio|sticker|document)Message$/.test(mediaType || '')
          ? extracted
          : null;
      },
      configurable: true
    },
    mediaType: {
      get() {
        return message.mediaMessage ? messageType(message.mediaMessage) : null;
      },
      configurable: true
    },
    quoted: {
      get() {
        const context = content?.contextInfo;
        const quotedMessage = context?.quotedMessage;
        if (!quotedMessage) return null;

        const quotedType = messageType(quotedMessage);
        const quotedContent = quotedMessage[quotedType];

        return {
          id: context.stanzaId,
          chat: context.remoteJid || remoteJid,
          sender: normalizeJid(context.participant, conn),
          fromMe: areJidsSameUser(context.participant, conn.user?.jid),
          mtype: quotedType,
          text: quotedContent?.text || quotedContent?.caption || quotedContent?.conversation || '',
          message: quotedMessage,
          reply: (text, jid, extra) => conn.reply(jid || context.remoteJid || remoteJid, text, {
            key: {
              remoteJid: context.remoteJid || remoteJid,
              id: context.stanzaId,
              participant: context.participant
            },
            message: quotedMessage
          }, extra),
          download: () => conn.downloadM(quotedContent, quotedType.replace(/Message/i, ''))
        };
      },
      configurable: true
    }
  });

  message.reply = (text, jid, extra) => conn.reply(jid || remoteJid, text, message, extra);
  message.download = save => conn.downloadM(message.mediaMessage?.[message.mediaType], message.mediaType?.replace(/Message/i, ''), save);
  message.delete = () => conn.sendMessage(remoteJid, { delete: message.key });
  message.react = text => conn.sendMessage(remoteJid, { react: { text, key: message.key } });
  message.copy = () => smsg(conn, proto.WebMessageInfo.fromObject(message.toJSON()));
  message.forward = (jid, force = false, extra = {}) =>
    conn.sendMessage(jid, { forward: message, force, ...extra }, extra);
  message.copyNForward = (jid, force = false, extra = {}) =>
    conn.copyNForward(jid, message, force, extra);
  message.cMod = (jid, text, sender, extra) =>
    conn.cMod(jid, message, text, sender, extra);

  return message;
}

export function serialize() {
  const prototype = proto.WebMessageInfo.prototype;

  Object.defineProperties(prototype, {
    conn: { value: undefined, writable: true },
    id: { get() { return this.key?.id; } },
    chat: {
      get() {
        const jid = this.key?.remoteJid
          || this.message?.senderKeyDistributionMessage?.groupId
          || '';
        return typeof jid === 'string' ? jid.decodeJid() : jid;
      }
    },
    isGroup: { get() { return this.chat.endsWith('@g.us'); } },
    sender: {
      get() {
        return this.conn?.decodeJid(
          this.key?.fromMe && this.conn?.user.id
          || this.participant
          || this.key?.participant
          || this.chat
        );
      }
    },
    fromMe: {
      get() {
        return this.key?.fromMe
          || areJidsSameUser(this.conn?.user.id, this.sender)
          || false;
      }
    },
    mtype: { get() { return messageType(this.message) || ''; } },
    msg: { get() { return this.message?.[this.mtype] || null; } },
    text: {
      get() {
        const value = this.msg;
        return value?.text || value?.conversation || value?.caption
          || value?.contentText || value?.selectedDisplayText || '';
      },
      set(value) {
        this._text = value;
      }
    },
    mentionedJid: {
      get() {
        return this.msg?.contextInfo?.mentionedJid || [];
      }
    }
  });

  return prototype;
}

export function logic(check, input, output) {
  if (input.length !== output.length) {
    throw new Error('Input e Output devono avere la stessa lunghezza');
  }

  const index = input.findIndex(value => util.isDeepStrictEqual(check, value));
  return index < 0 ? null : output[index];
}

export function protoType() {
  Buffer.prototype.toArrayBuffer = function () {
    return this.buffer.slice(this.byteOffset, this.byteOffset + this.byteLength);
  };

  Buffer.prototype.toArrayBufferV2 = Buffer.prototype.toArrayBuffer;

  ArrayBuffer.prototype.toBuffer = function () {
    return Buffer.from(this);
  };

  Uint8Array.prototype.getFileType =
    ArrayBuffer.prototype.getFileType =
    Buffer.prototype.getFileType = function () {
      return fileTypeFromBuffer(this);
    };

  String.prototype.isNumber = Number.prototype.isNumber = function () {
    return !Number.isNaN(parseInt(this, 10));
  };

  String.prototype.capitalize = function () {
    return this.charAt(0).toUpperCase() + this.slice(1);
  };

  String.prototype.capitalizeV2 = function () {
    return this.split(' ').map(word => word.capitalize()).join(' ');
  };

  String.prototype.decodeJid = function () {
    if (!/:\d+@/i.test(this)) return this.trim();
    const decoded = jidDecode(this) || {};
    return decoded.user && decoded.server
      ? `${decoded.user}@${decoded.server}`
      : this.trim();
  };

  Number.prototype.toTimeString = function () {
    const seconds = Math.floor((this / 1000) % 60);
    const minutes = Math.floor((this / 60000) % 60);
    const hours = Math.floor((this / 3600000) % 24);
    const days = Math.floor(this / 86400000);

    return [
      days && `${days} giorno/i`,
      hours && `${hours} ora/e`,
      minutes && `${minutes} minuto/i`,
      seconds && `${seconds} secondo/i`
    ].filter(Boolean).join(' ');
  };

  const random = function () {
    if (Array.isArray(this) || this instanceof String) {
      return this[Math.floor(Math.random() * this.length)];
    }
    return Math.floor(Math.random() * this);
  };

  Number.prototype.getRandom =
    String.prototype.getRandom =
    Array.prototype.getRandom = random;
}


Il mer 23 dic 2026, 19:46 Artyom Pennini <artyom.pennini@gmail.com> ha scritto:
import path from 'path';
import fs from 'fs';
import util from 'util';
import chalk from 'chalk';
import fetch from 'node-fetch';
import PhoneNumber from 'awesome-phonenumber';
import { fileTypeFromBuffer } from 'file-type';
import { fileURLToPath } from 'url';
import { EventEmitter } from 'events';
import { toAudio } from './converter.js';

const {
  makeWASocket: createWASocket,
  proto,
  downloadContentFromMessage,
  jidDecode,
  jidNormalizedUser,
  areJidsSameUser,
  generateWAMessage,
  generateForwardMessageContent,
  generateWAMessageFromContent,
  WAMessageStubType,
  extractMessageContent,
  WA_DEFAULT_EPHEMERAL,
  prepareWAMessageMedia
} = await import('@whiskeysockets/baileys');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AFK_FILE = path.join(__dirname, '..', 'data', 'afk.json');
const AFK_NOTICE = Symbol('afkNotice');
const nullish = value => value == null;
const messageType = message => {
  const keys = Object.keys(message || {});
  return keys.find(key => !['senderKeyDistributionMessage', 'messageContextInfo'].includes(key)) || keys.at(-1);
};

function normalizeJid(jid, conn) {
  return jid ? jidNormalizedUser(conn.decodeJid(jid)) : null;
}

function readAfk() {
  try {
    return JSON.parse(fs.readFileSync(AFK_FILE, 'utf8')) || {};
  } catch {
    return {};
  }
}

function mentionsOf(message) {
  return [...new Set([
    ...(message?.mentions || []),
    ...(message?.contextInfo?.mentionedJid || [])
  ].filter(Boolean))];
}

function buttonsOf(buttons = [], copy, urls = [], lists = []) {
  return [
    ...buttons.map(([label, id]) => ({
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: label, id })
    })),
    ...(copy ? [{
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({ display_text: 'Copy', copy_code: copy })
    }] : []),
    ...urls.map(([label, url]) => ({
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({ display_text: label, url, merchant_url: url })
    })),
    ...lists.map(([title, sections]) => ({
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title, sections })
    }))
  ];
}

function logger() {
  const write = (label, color, args) => console.log(
    label,
    `[${new Date().toUTCString()}]:`,
    color(util.format(...args))
  );

  return {
    info: (...args) => write(chalk.bold.bgRgb(51, 204, 51)('INFO '), chalk.cyan, args),
    error: (...args) => write(chalk.bold.bgRgb(247, 38, 33)('ERROR '), chalk.rgb(255, 38, 0), args),
    warn: (...args) => write(chalk.bold.bgRgb(255, 153, 0)('WARNING '), chalk.redBright, args),
    trace: (...args) => write(chalk.grey('TRACE '), chalk.white, args),
    debug: (...args) => write(chalk.bold.bgRgb(66, 167, 245)('DEBUG '), chalk.white, args)
  };
}

function installAfkFilter(conn) {
  if (conn.__afkFilter || typeof conn.sendMessage !== 'function') return;

  const send = conn.sendMessage.bind(conn);
  conn.sendMessage = async (jid, message, options) => {
    if (!jid?.endsWith?.('@g.us') || !message || message[AFK_NOTICE]) {
      return send(jid, message, options);
    }

    const afk = new Set(
      Object.entries(readAfk())
        .filter(([, data]) => !data?.onlyGroup || data.onlyGroup === jid)
        .map(([user]) => normalizeJid(user, conn))
        .filter(Boolean)
    );

    const skipped = [];
    const keep = user => {
      const normalized = normalizeJid(user, conn);
      if (normalized && afk.has(normalized)) {
        skipped.push(user);
        return false;
      }
      return true;
    };

    if (Array.isArray(message.mentions)) message.mentions = message.mentions.filter(keep);
    if (Array.isArray(message.contextInfo?.mentionedJid)) {
      message.contextInfo = {
        ...message.contextInfo,
        mentionedJid: message.contextInfo.mentionedJid.filter(keep)
      };
    }

    const result = await send(jid, message, options);
    if (skipped.length) {
      const names = await Promise.all([...new Set(skipped)].map(async user => {
        try {
          return `• ${await conn.getName(user) || user.split('@')[0]}`;
        } catch {
          return `• ${user.split('@')[0]}`;
        }
      }));

      await send(jid, {
        [AFK_NOTICE]: true,
        text: `🚫 *Menzioni omesse perché AFK:*\n${names.join('\n')}`
      }, options);
    }

    return result;
  };

  conn.__afkFilter = true;
}

export function makeWASocket(connectionOptions, options = {}) {
  const conn = createWASocket(connectionOptions);
  if (!conn.ev) conn.ev = new EventEmitter();

  Object.assign(conn, { chats: { ...(options.chats || {}) } });

  Object.defineProperties(conn, {
    decodeJid: {
      value(jid) {
        return typeof jid === 'string' ? jid.decodeJid() : jid || null;
      }
    },
    logger: { get: logger, enumerable: true },
    getFile: {
      async value(input, save = false) {
        let response;
        let filename;
        let data;

        if (Buffer.isBuffer(input)) data = input;
        else if (input instanceof ArrayBuffer) data = input.toBuffer();
        else if (typeof input === 'string' && /^data:.*?\/.*?;base64,/i.test(input)) {
          data = Buffer.from(input.split(',')[1], 'base64');
        } else if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
          response = await fetch(input);
          data = Buffer.from(await response.arrayBuffer());
        } else if (typeof input === 'string') {
          try {
            await fs.promises.access(input);
            filename = input;
            data = await fs.promises.readFile(input);
          } catch {
            data = Buffer.from(input);
          }
        } else data = Buffer.alloc(0);

        if (!Buffer.isBuffer(data)) throw new TypeError('Result is not a buffer');

        const type = await fileTypeFromBuffer(data) || {
          mime: 'application/octet-stream',
          ext: 'bin'
        };

        if (data.length && save && !filename) {
          filename = path.join(__dirname, '..', 'temp', `${Date.now()}.${type.ext}`);
          await fs.promises.writeFile(filename, data);
        }

        return {
          response,
          filename,
          ...type,
          data,
          deleteFile: () => filename && fs.promises.unlink(filename)
        };
      },
      enumerable: true
    },
    parseMention: {
      value: (text = '') => [...text.matchAll(/@([0-9]{5,16}|0)/g)]
        .map(([, number]) => `${number}@s.whatsapp.net`),
      enumerable: true
    },
    reply: {
      value(jid, text = '', quoted, sendOptions) {
        return Buffer.isBuffer(text)
          ? conn.sendFile(jid, text, 'file', '', quoted, false, sendOptions)
          : conn.sendMessage(jid, { ...sendOptions, text }, { quoted, ...sendOptions });
      }
    },
    waitEvent: {
      value(event, predicate = () => true, maxTries = 25) {
        return new Promise((resolve, reject) => {
          let tries = 0;
          const listener = (...args) => {
            if (++tries > maxTries) {
              conn.ev.off(event, listener);
              reject(new Error('Max tries reached'));
            } else if (predicate(...args)) {
              conn.ev.off(event, listener);
              resolve(...args);
            }
          };
          conn.ev.on(event, listener);
        });
      }
    },
    downloadM: {
      async value(message, type, save) {
        if (!message?.url && !message?.directPath) return Buffer.alloc(0);
        const stream = await downloadContentFromMessage(message, type);
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const buffer = Buffer.concat(chunks);
        if (!save) return buffer;
        return (await conn.getFile(buffer, true)).filename || buffer;
      }
    },
    sendFile: {
      async value(jid, input, filename = '', caption = '', quoted, ptt = false, sendOptions = {}) {
        const file = await conn.getFile(input, true);
        let { data, mime, ext } = file;
        let filePath = file.filename;
        let type = 'document';
        let mimetype = sendOptions.mimetype || mime;

        if (/webp/.test(mime) || (/image/.test(mime) && sendOptions.asSticker)) type = 'sticker';
        else if (/image/.test(mime)) type = 'image';
        else if (/video/.test(mime)) type = 'video';
        else if (/audio/.test(mime)) {
          const converted = await toAudio(data, ext);
          data = converted.data;
          filePath = converted.filename;
          type = 'audio';
          mimetype = sendOptions.mimetype || 'audio/mpeg; codecs=opus';
        }

        const { asSticker, asLocation, asVideo, asDocument, asImage, ...extra } = sendOptions;
        if (asDocument) type = 'document';

        const message = {
          ...extra,
          caption,
          ptt,
          [type]: { url: filePath },
          mimetype,
          fileName: filename || path.basename(filePath || 'file')
        };

        try {
          return await conn.sendMessage(jid, message, { quoted, ...extra });
        } catch {
          return conn.sendMessage(jid, { ...message, [type]: data }, { quoted, ...extra });
        }
      },
      enumerable: true
    },
    sendContact: {
      async value(jid, contacts, quoted, extra = {}) {
        if (typeof contacts[0] === 'string') contacts = [contacts];

        const entries = await Promise.all(contacts.map(async ([number, name]) => {
          const digits = number.replace(/\D/g, '');
          const contactJid = `${digits}@s.whatsapp.net`;
          const business = await conn.getBusinessProfile(contactJid).catch(() => null);
          const international = PhoneNumber(`+${digits}`).getNumber('international');

          return {
            displayName: name,
            vcard: [
              'BEGIN:VCARD',
              'VERSION:3.0',
              `N:;${name.replace(/\n/g, '\\n')};;;`,
              `FN:${name.replace(/\n/g, '\\n')}`,
              `TEL;type=CELL;type=VOICE;waid=${digits}:${international}`,
              business?.description ? `X-WA-BIZ-DESCRIPTION:${business.description}` : '',
              'END:VCARD'
            ].filter(Boolean).join('\n')
          };
        }));

        return conn.sendMessage(jid, {
          ...extra,
          contacts: {
            displayName: entries.length > 1 ? `${entries.length} contatti` : entries[0]?.displayName,
            contacts: entries
          }
        }, { quoted, ...extra });
      },
      enumerable: true
    },
    sendButton: {
      async value(jid, text = '', footer = '', media, buttons = [], copy, urls = [], lists = [], quoted, extra = {}) {
        let imageMessage;
        let videoMessage;

        if (media) {
          const file = await conn.getFile(media);
          if (file.mime.startsWith('image/')) {
            imageMessage = (await prepareWAMessageMedia(
              { image: file.data },
              { upload: conn.waUploadToServer }
            )).imageMessage;
          } else if (file.mime.startsWith('video/')) {
            videoMessage = (await prepareWAMessageMedia(
              { video: file.data },
              { upload: conn.waUploadToServer }
            )).videoMessage;
          }
        }

        if (buttons.length && !copy && !urls.length && !lists.length) {
          const hasMedia = imageMessage || videoMessage;
          return conn.sendMessage(jid, {
            text: hasMedia ? undefined : text,
            caption: hasMedia ? text : undefined,
            footer,
            buttons: buttons.map(([label, id]) => ({
              buttonId: id,
              buttonText: { displayText: label },
              type: 1
            })),
            headerType: hasMedia ? 4 : 1,
            ...(imageMessage ? { image: imageMessage } : {}),
            ...(videoMessage ? { video: videoMessage } : {}),
            ...extra
          }, { quoted });
        }

        const content = {
          body: { text },
          footer: { text: footer },
          header: {
            hasMediaAttachment: !!(imageMessage || videoMessage),
            imageMessage: imageMessage || null,
            videoMessage: videoMessage || null
          },
          nativeFlowMessage: {
            buttons: buttonsOf(buttons, copy, urls, lists),
            messageParamsJson: ''
          }
        };

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: { message: { interactiveMessage: content } }
        }, { userJid: conn.user.jid, quoted });

        return conn.relayMessage(jid, message.message, {
          messageId: message.key.id,
          ...extra
        });
      },
      enumerable: true
    },
    sendButton2: {
      value: (...args) => conn.sendButton(...args),
      enumerable: true
    },
    sendNCarousel: {
      value: (...args) => conn.sendButton(...args),
      enumerable: true
    },
    sendCarousel: {
      async value(jid, text = '', footer = '', cards = [], quoted, extra = {}) {
        if (cards.length < 2) {
          if (cards[0]) return conn.sendButton(jid, ...cards[0], quoted, extra);
          return null;
        }

        const prepared = await Promise.all(cards.map(async ([cardText = '', cardFooter = '', media, buttons = [], copy, urls = [], lists = []]) => {
          let imageMessage;
          let videoMessage;

          if (media) {
            const file = await conn.getFile(media);
            if (file.mime.startsWith('image/')) {
              imageMessage = (await prepareWAMessageMedia(
                { image: file.data },
                { upload: conn.waUploadToServer, ...extra }
              )).imageMessage;
            } else if (file.mime.startsWith('video/')) {
              videoMessage = (await prepareWAMessageMedia(
                { video: file.data },
                { upload: conn.waUploadToServer, ...extra }
              )).videoMessage;
            }
          }

          return proto.Message.InteractiveMessage.fromObject({
            body: { text: cardFooter },
            footer: { text: '' },
            header: {
              title: cardText,
              subtitle: '',
              hasMediaAttachment: !!(imageMessage || videoMessage),
              imageMessage: imageMessage || null,
              videoMessage: videoMessage || null
            },
            nativeFlowMessage: {
              buttons: buttonsOf(buttons, copy, urls, lists)
            }
          });
        }));

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              messageContextInfo: {
                deviceListMetadata: {},
                deviceListMetadataVersion: 2
              },
              interactiveMessage: {
                body: { text },
                footer: { text: footer },
                header: { title: text, subtitle: text, hasMediaAttachment: false },
                carouselMessage: { cards: prepared }
              }
            }
          }
        }, {
          userJid: conn.user.jid,
          quoted,
          upload: conn.waUploadToServer,
          ephemeralExpiration: WA_DEFAULT_EPHEMERAL
        });

        return conn.relayMessage(jid, message.message, { messageId: message.key.id });
      },
      enumerable: true
    },
    sendAlbumMessage: {
      async value(jid, medias, caption = '', quoted = null) {
        const album = generateWAMessageFromContent(jid, {
          albumMessage: {
            expectedImageCount: medias.filter(media => media.type === 'image').length,
            expectedVideoCount: medias.filter(media => media.type === 'video').length
          }
        }, { quoted });

        await conn.relayMessage(jid, album.message, { messageId: album.key.id });

        for (const [index, media] of medias.entries()) {
          const message = await generateWAMessage(jid, {
            [media.type]: media.data,
            ...(index === 0 ? { caption } : {})
          }, { upload: conn.waUploadToServer });

          message.message.messageContextInfo = {
            messageAssociation: {
              associationType: 1,
              parentMessageKey: album.key
            }
          };

          await conn.relayMessage(jid, message.message, { messageId: message.key.id });
        }

        return album;
      },
      enumerable: true
    },
    sendList: {
      async value(jid, placeholder, caption, title, imageUrl, sections, quoted, extra = {}) {
        let imageMessage;

        if (imageUrl) {
          const response = await fetch(imageUrl);
          const data = Buffer.from(await response.arrayBuffer());
          const type = await fileTypeFromBuffer(data);

          if (type?.mime.startsWith('image/')) {
            imageMessage = (await prepareWAMessageMedia(
              { image: data },
              { upload: conn.waUploadToServer }
            )).imageMessage;
          }
        }

        const rows = sections.map(section => ({
          title: section.title || 'Section',
          rows: section.rows.map(row => ({
            rowId: row.id || row.rowId,
            title: `${row.header ? `${row.header} ` : ''}${row.title}`,
            description: row.description
          }))
        }));

        const message = generateWAMessageFromContent(jid, {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                body: { text: caption },
                footer: { text: placeholder },
                header: { hasMediaAttachment: !!imageMessage, imageMessage: imageMessage || null },
                nativeFlowMessage: {
                  buttons: [{
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: title || 'Seleziona',
                      sections: rows
                    })
                  }]
                }
              }
            }
          }
        }, { userJid: conn.user.jid, quoted });

        return conn.relayMessage(jid, message.message, {
          messageId: message.key.id,
          ...extra
        });
      },
      enumerable: true
    },
    sendPoll: {
      value(jid, name = '', choices = [], extra = {}) {
        if (typeof choices[0] === 'string') choices = [choices];
        return conn.relayMessage(jid, {
          pollCreationMessage: {
            name,
            options: choices.map(choice => ({ optionName: choice[0] || '' })),
            selectableOptionsCount: 1
          }
        }, extra);
      },
      enumerable: true
    },
    sendHydrated: {
      value(jid, text = '', footer = '', media, url, urlText, call, callText, buttons = [], quoted, extra = {}) {
        const templateButtons = [];
        const addButtons = (values, labels, key, labelKey) => {
          if (!values && !labels) return;
          values = Array.isArray(values) ? values : [values];
          labels = Array.isArray(labels) ? labels : [labels];

          values.forEach((value, index) => {
            templateButtons.push({
              index: templateButtons.length + 1,
              [key]: {
                [labelKey]: labels[index] || value || '',
                [key === 'urlButton' ? 'url' : 'phoneNumber']: value || labels[index] || ''
              }
            });
          });
        };

        addButtons(url, urlText, 'urlButton', 'displayText');
        addButtons(call, callText, 'callButton', 'displayText');

        if (buttons.length) {
          if (typeof buttons[0] === 'string') buttons = [buttons];
          buttons.forEach(([label, id]) => templateButtons.push({
            index: templateButtons.length + 1,
            quickReplyButton: {
              displayText: label || id || '',
              id: id || label || ''
            }
          }));
        }

        const message = {
          ...extra,
          [media ? 'caption' : 'text']: text,
          footer,
          templateButtons
        };

        if (media) {
          const file = await conn.getFile(media);
          message[/video/.test(file.mime) ? 'video' : /image/.test(file.mime) ? 'image' : 'document'] = file.data;
        }

        return conn.sendMessage(jid, message, {
          quoted,
          upload: conn.waUploadToServer,
          ...extra
        });
      },
      enumerable: true
    },
    sendHydrated2: {
      value: (...args) => conn.sendHydrated(...args),
      enumerable: true
    },
    sendNyanCat: {
      async value(jid, text = '', buffer, title, body, url, quoted) {
        if (buffer) buffer = (await conn.getFile(buffer)).data;

        const message = generateWAMessageFromContent(jid, {
          extendedTextMessage: {
            text,
            contextInfo: {
              externalAdReply: { title, body, thumbnail: buffer, sourceUrl: url },
              mentionedJid: conn.parseMention(text)
            }
          }
        }, { quoted });

        return conn.relayMessage(jid, message.message, { messageId: message.key.id });
      },
      enumerable: true
    },
    sendPayment: {
      value(jid, amount, text) {
        return conn.relayMessage(jid, {
          requestPaymentMessage: {
            currencyCodeIso4217: 'PEN',
            amount1000: amount,
            requestFrom: null,
            noteMessage: {
              extendedTextMessage: {
                text,
                contextInfo: { mentionedJid: conn.parseMention(text) }
              }
            }
          }
        }, {});
      },
      enumerable: true
    },
    relayWAMessage: {
      async value(message) {
        await conn.sendPresenceUpdate(
          message.message?.audioMessage ? 'recording' : 'composing',
          message.key.remoteJid
        );

        const result = await conn.relayMessage(
          message.key.remoteJid,
          message.message,
          { messageId: message.key.id }
        );

        conn.ev.emit('messages.upsert', { messages: [message], type: 'append' });
        return result;
      },
      enumerable: true
    },
    cMod: {
      value(jid, message, text = '', sender = conn.user.jid, extra = {}) {
        const copy = message.toJSON();
        delete copy.message.messageContextInfo;
        delete copy.message.senderKeyDistributionMessage;

        const type = messageType(copy.message);
        const content = copy.message[type];

        if (typeof content === 'string') copy.message[type] = text || content;
        else {
          if (content.caption) content.caption = text || content.caption;
          else if (content.text) content.text = text || content.text;

          copy.message[type] = {
            ...content,
            ...extra,
            contextInfo: {
              ...(content.contextInfo || {}),
              mentionedJid: extra.mentions || content.contextInfo?.mentionedJid || []
            }
          };
        }

        if (copy.participant) copy.participant = sender || copy.participant;
        if (copy.key.participant) copy.key.participant = sender || copy.key.participant;

        copy.key.remoteJid = jid;
        copy.key.fromMe = areJidsSameUser(sender, conn.user.id);
        return proto.WebMessageInfo.fromObject(copy);
      },
      enumerable: true
    },
    copyNForward: {
      async value(jid, message, score = true, extra = {}) {
        const type = messageType(message.message);
        let content = generateForwardMessageContent(message, !!score);
        const forwardedType = messageType(content);

        if (typeof score === 'number' && score > 1) {
          content[forwardedType].contextInfo.forwardingScore += score;
        }

        content[forwardedType].contextInfo = {
          ...(message.message[type].contextInfo || {}),
          ...(content[forwardedType].contextInfo || {})
        };

        const forwarded = generateWAMessageFromContent(jid, content, {
          ...extra,
          userJid: conn.user.jid
        });

        await conn.relayMessage(jid, forwarded.message, {
          messageId: forwarded.key.id
        });

        return forwarded;
      },
      enumerable: true
    },
    fakeReply: {
      value(jid, text = '', fakeJid = conn.user.jid, fakeText = '', groupJid, extra) {
        return conn.reply(jid, text, {
          key: {
            fromMe: areJidsSameUser(fakeJid, conn.user.id),
            participant: fakeJid,
            ...(groupJid ? { remoteJid: groupJid } : {})
          },
          message: { conversation: fakeText },
          ...extra
        });
      },
      enumerable: true
    },
    getName: {
      async value(jid = '', withoutContact = false) {
        jid = conn.decodeJid(jid);
        if (jid?.endsWith('@g.us')) {
          const group = conn.chats[jid] || await conn.groupMetadata(jid) || {};
          return group.name || group.subject || jid;
        }

        const contact = jid === '0@s.whatsapp.net'
          ? { vname: 'WhatsApp' }
          : areJidsSameUser(jid, conn.user.id)
            ? conn.user
            : conn.chats[jid] || {};

        return (withoutContact ? '' : contact.name)
          || contact.subject
          || contact.vname
          || contact.notify
          || contact.verifiedName
          || PhoneNumber(`+${jid.split('@')[0]}`).getNumber('international')
          || jid;
      },
      enumerable: true
    },
    loadMessage: {
      value(id) {
        for (const chat of Object.values(conn.chats)) {
          const messages = chat.messages || {};
          const found = Object.values(messages).find(message => message.key?.id === id);
          if (found) return found;
        }
      },
      enumerable: true
    },
    sendGroupV4Invite: {
      async value(jid, participant, inviteCode, expiration, groupName = 'unknown subject', caption = 'Invitation to join my WhatsApp group', jpegThumbnail, extra = {}) {
        const message = generateWAMessageFromContent(participant, {
          groupInviteMessage: {
            inviteCode,
            inviteExpiration: Number(expiration) || Date.now() + 3 * 86400000,
            groupJid: jid,
            groupName: groupName || await conn.getName(jid),
            jpegThumbnail: Buffer.isBuffer(jpegThumbnail) ? jpegThumbnail : null,
            caption
          }
        }, extra);

        await conn.relayMessage(participant, message.message, {
          messageId: message.key.id
        });

        return message;
      },
      enumerable: true
    },
    processMessageStubType: {
      async value(message) {
        if (!message.messageStubType) return;

        const chat = conn.decodeJid(
          message.key.remoteJid
          || message.message?.senderKeyDistributionMessage?.groupId
          || ''
        );

        if (!chat || chat === 'status@broadcast') return;

        const params = message.messageStubParameters || [];
        if (message.messageStubType === WAMessageStubType.REVOKE) {
          conn.ev.emit('groups.update', [{ id: chat, revoke: params[0] }]);
        } else if (message.messageStubType === WAMessageStubType.GROUP_CHANGE_ICON) {
          conn.ev.emit('groups.update', [{ id: chat, icon: params[0] }]);
        }

        if (!chat.endsWith('@g.us')) return;

        const metadata = await conn.groupMetadata(chat).catch(() => null);
        if (metadata) {
          conn.chats[chat] = {
            ...conn.chats[chat],
            id: chat,
            isChats: true,
            subject: metadata.subject,
            metadata
          };
        }
      },
      enumerable: true
    },
    insertAllGroup: {
      async value() {
        const groups = await conn.groupFetchAllParticipating().catch(() => ({}));
        for (const [jid, group] of Object.entries(groups)) {
          conn.chats[jid] = {
            ...conn.chats[jid],
            id: jid,
            subject: group.subject,
            metadata: group,
            isChats: true
          };
        }
        return conn.chats;
      },
      enumerable: true
    },
    pushMessage: {
      async value(messages) {
        for (const message of Array.isArray(messages) ? messages : [messages]) {
          if (!message) continue;

          try {
            if (message.messageStubType && message.messageStubType !== WAMessageStubType.CIPHERTEXT) {
              await conn.processMessageStubType(message);
            }

            const chat = conn.decodeJid(message.key?.remoteJid || '');
            if (!chat || chat === 'status@broadcast') continue;

            const group = chat.endsWith('@g.us');
            conn.chats[chat] ||= { id: chat, isChats: true };
            const chatInfo = conn.chats[chat];
            chatInfo.isChats = true;
            if (!chatInfo.messages) chatInfo.messages = {};

            if (group && (!chatInfo.subject || !chatInfo.metadata)) {
              const metadata = await conn.groupMetadata(chat).catch(() => ({}));
              chatInfo.subject ||= metadata.subject || '';
              chatInfo.metadata ||= metadata;
            }

            const sender = conn.decodeJid(
              message.key?.fromMe && conn.user.id
              || message.participant
              || message.key?.participant
              || chat
            );

            if (!group && !chatInfo.name) chatInfo.name = message.pushName || '';
            if (!message.key?.fromMe && message.message) {
              delete message.message.messageContextInfo;
              delete message.message.senderKeyDistributionMessage;
              chatInfo.messages[message.key.id] = message;
            }
          } catch (error) {
            console.error(error);
          }
        }
      },
      enumerable: true
    },
    serializeM: {
      value: message => smsg(conn, message),
      enumerable: true
    }
  });

  if (sock.user?.id) sock.user.jid = sock.decodeJid(sock.user.id);

  if (typeof conn.chatRead !== 'function') {
    conn.chatRead = (jid, participant = conn.user.jid, id) =>
      conn.sendReadReceipt(jid, participant, [id]);
  }

  if (typeof conn.setStatus !== 'function') {
    conn.setStatus = status => conn.query({
      tag: 'iq',
      attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'status' },
      content: [{ tag: 'status', attrs: {}, content: Buffer.from(status) }]
    });
  }

  installAfkFilter(conn);
  return conn;
}

export function smsg(conn, message) {
  if (!message) return message;

  if (proto?.WebMessageInfo?.fromObject) {
    message = proto.WebMessageInfo.fromObject(message);
  }

  message.conn = conn;

  const remoteJid = normalizeJid(message.key?.remoteJid, conn);
  const sender = normalizeJid(
    message.key?.fromMe && conn.user?.id
      || message.key?.participant
      || message.participant
      || remoteJid,
    conn
  );

  Object.assign(message, {
    from: remoteJid,
    chat: remoteJid,
    id: message.key?.id,
    isGroup: remoteJid?.endsWith('@g.us') || false,
    sender
  });

  const type = messageType(message.message);
  const content = message.message?.[type];

  Object.defineProperties(message, {
    mtype: { value: type, configurable: true },
    msg: { value: content, configurable: true },
    text: {
      get() {
        return content?.text
          || content?.conversation
          || content?.caption
          || content?.contentText
          || content?.selectedDisplayText
          || '';
      },
      configurable: true
    },
    mentionedJid: {
      get: () => content?.contextInfo?.mentionedJid || [],
      configurable: true
    },
    mediaMessage: {
      get() {
        const extracted = extractMessageContent(message.message);
        const mediaType = messageType(extracted);
        return /^(image|video|audio|sticker|document)Message$/.test(mediaType || '')
          ? extracted
          : null;
      },
      configurable: true
    },
    mediaType: {
      get() {
        return message.mediaMessage ? messageType(message.mediaMessage) : null;
      },
      configurable: true
    },
    quoted: {
      get() {
        const context = content?.contextInfo;
        const quotedMessage = context?.quotedMessage;
        if (!quotedMessage) return null;

        const quotedType = messageType(quotedMessage);
        const quotedContent = quotedMessage[quotedType];

        return {
          id: context.stanzaId,
          chat: context.remoteJid || remoteJid,
          sender: normalizeJid(context.participant, conn),
          fromMe: areJidsSameUser(context.participant, conn.user?.jid),
          mtype: quotedType,
          text: quotedContent?.text || quotedContent?.caption || quotedContent?.conversation || '',
          message: quotedMessage,
          reply: (text, jid, extra) => conn.reply(jid || context.remoteJid || remoteJid, text, {
            key: {
              remoteJid: context.remoteJid || remoteJid,
              id: context.stanzaId,
              participant: context.participant
            },
            message: quotedMessage
          }, extra),
          download: () => conn.downloadM(quotedContent, quotedType.replace(/Message/i, ''))
        };
      },
      configurable: true
    }
  });

  message.reply = (text, jid, extra) => conn.reply(jid || remoteJid, text, message, extra);
  message.download = save => conn.downloadM(message.mediaMessage?.[message.mediaType], message.mediaType?.replace(/Message/i, ''), save);
  message.delete = () => conn.sendMessage(remoteJid, { delete: message.key });
  message.react = text => conn.sendMessage(remoteJid, { react: { text, key: message.key } });
  message.copy = () => smsg(conn, proto.WebMessageInfo.fromObject(message.toJSON()));
  message.forward = (jid, force = false, extra = {}) =>
    conn.sendMessage(jid, { forward: message, force, ...extra }, extra);
  message.copyNForward = (jid, force = false, extra = {}) =>
    conn.copyNForward(jid, message, force, extra);
  message.cMod = (jid, text, sender, extra) =>
    conn.cMod(jid, message, text, sender, extra);

  return message;
}

export function serialize() {
  const prototype = proto.WebMessageInfo.prototype;

  Object.defineProperties(prototype, {
    conn: { value: undefined, writable: true },
    id: { get() { return this.key?.id; } },
    chat: {
      get() {
        const jid = this.key?.remoteJid
          || this.message?.senderKeyDistributionMessage?.groupId
          || '';
        return typeof jid === 'string' ? jid.decodeJid() : jid;
      }
    },
    isGroup: { get() { return this.chat.endsWith('@g.us'); } },
    sender: {
      get() {
        return this.conn?.decodeJid(
          this.key?.fromMe && this.conn?.user.id
          || this.participant
          || this.key?.participant
          || this.chat
        );
      }
    },
    fromMe: {
      get() {
        return this.key?.fromMe
          || areJidsSameUser(this.conn?.user.id, this.sender)
          || false;
      }
    },
    mtype: { get() { return messageType(this.message) || ''; } },
    msg: { get() { return this.message?.[this.mtype] || null; } },
    text: {
      get() {
        const value = this.msg;
        return value?.text || value?.conversation || value?.caption
          || value?.contentText || value?.selectedDisplayText || '';
      },
      set(value) {
        this._text = value;
      }
    },
    mentionedJid: {
      get() {
        return this.msg?.contextInfo?.mentionedJid || [];
      }
    }
  });

  return prototype;
}

export function logic(check, input, output) {
  if (input.length !== output.length) {
    throw new Error('Input e Output devono avere la stessa lunghezza');
  }

  const index = input.findIndex(value => util.isDeepStrictEqual(check, value));
  return index < 0 ? null : output[index];
}

export function protoType() {
  Buffer.prototype.toArrayBuffer = function () {
    return this.buffer.slice(this.byteOffset, this.byteOffset + this.byteLength);
  };

  Buffer.prototype.toArrayBufferV2 = Buffer.prototype.toArrayBuffer;

  ArrayBuffer.prototype.toBuffer = function () {
    return Buffer.from(this);
  };

  Uint8Array.prototype.getFileType =
    ArrayBuffer.prototype.getFileType =
    Buffer.prototype.getFileType = function () {
      return fileTypeFromBuffer(this);
    };

  String.prototype.isNumber = Number.prototype.isNumber = function () {
    return !Number.isNaN(parseInt(this, 10));
  };

  String.prototype.capitalize = function () {
    return this.charAt(0).toUpperCase() + this.slice(1);
  };

  String.prototype.capitalizeV2 = function () {
    return this.split(' ').map(word => word.capitalize()).join(' ');
  };

  String.prototype.decodeJid = function () {
    if (!/:\d+@/i.test(this)) return this.trim();
    const decoded = jidDecode(this) || {};
    return decoded.user && decoded.server
      ? `${decoded.user}@${decoded.server}`
      : this.trim();
  };

  Number.prototype.toTimeString = function () {
    const seconds = Math.floor((this / 1000) % 60);
    const minutes = Math.floor((this / 60000) % 60);
    const hours = Math.floor((this / 3600000) % 24);
    const days = Math.floor(this / 86400000);

    return [
      days && `${days} giorno/i`,
      hours && `${hours} ora/e`,
      minutes && `${minutes} minuto/i`,
      seconds && `${seconds} secondo/i`
    ].filter(Boolean).join(' ');
  };

  const random = function () {
    if (Array.isArray(this) || this instanceof String) {
      return this[Math.floor(Math.random() * this.length)];
    }
    return Math.floor(Math.random() * this);
  };

  Number.prototype.getRandom =
    String.prototype.getRandom =
    Array.prototype.getRandom = random;
}
