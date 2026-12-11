import type { ChatSummary, Language, MessageItem } from '../types';

function sanitizeDownloadBase(raw: string): string {
  const clean = raw
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || 'chat';
}

function getLocale(lang: Language): string {
  if (lang === 'tj') return 'tg-TJ';
  if (lang === 'en') return 'en-US';
  if (lang === 'zh') return 'zh-CN';
  return 'ru-RU';
}

function formatMessageSummaryLine(
  msg: MessageItem,
  senderName: string,
  lang: Language,
): string {
  const timeStr = new Date(msg.createdAt).toLocaleString(getLocale(lang), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  let body = msg.text || '';
  if (msg.type === 'image') {
    body = `[Photo${msg.fileName ? `: ${msg.fileName}` : ''}]${body ? ` ${body}` : ''}`;
  } else if (msg.type === 'voice') {
    body = `[Voice ${msg.durationSec || 0}s]${msg.transcript ? ` "${msg.transcript}"` : ''}`;
  } else if (msg.type === 'file') {
    body = `[File: ${msg.fileName || 'attachment'}]${body ? ` ${body}` : ''}`;
  } else if (msg.type === 'location') {
    body = `[Location: ${msg.locationName || `${msg.latitude}, ${msg.longitude}`}]`;
  } else if (msg.type === 'poll' && msg.poll) {
    const opts = msg.poll.options.map((o) => `${o.text} (${o.voterIds.length})`).join(' | ');
    body = `[Poll: ${msg.poll.question}] -> ${opts}`;
  } else if (msg.type === 'call') {
    body = `[Call: ${msg.callType || 'audio'} - ${msg.callStatus || 'completed'}]`;
  } else if (msg.type === 'sticker') {
    body = `[Sticker: ${msg.text || msg.stickerId || ''}]`;
  }

  const replyPrefix = msg.replyTo ? `(Reply to ${msg.replyTo.senderName}) ` : '';
  const fwdPrefix = msg.forwardedFrom ? `(Forwarded from ${msg.forwardedFrom.senderName}) ` : '';
  const editedSuffix = msg.editedAt ? ' [edited]' : '';
  return `[${timeStr}] ${senderName}: ${fwdPrefix}${replyPrefix}${body}${editedSuffix}`;
}

function triggerFileDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportChatHistory(
  format: 'txt' | 'json',
  chat: ChatSummary,
  chatTitle: string,
  messages: MessageItem[],
  lang: Language,
): void {
  const senderLookup = new Map(chat.participants.map((p) => [p.id, p.displayName]));
  const dateTag = new Date().toISOString().slice(0, 10);
  const safeBase = sanitizeDownloadBase(chatTitle);

  if (format === 'json') {
    const payload = {
      exportedAt: new Date().toISOString(),
      chat: {
        id: chat.id,
        type: chat.type,
        title: chatTitle,
        participantCount: chat.participants.length,
      },
      messages: messages.map((m) => ({
        id: m.id,
        type: m.type,
        senderId: m.senderId,
        senderName: senderLookup.get(m.senderId) || m.senderId,
        text: m.text,
        ...(m.stickerId ? { stickerId: m.stickerId } : {}),
        ...(m.fileName ? { fileName: m.fileName } : {}),
        ...(m.locationName ? { locationName: m.locationName } : {}),
        ...(m.poll ? { poll: m.poll } : {}),
        createdAt: m.createdAt,
        ...(m.editedAt ? { editedAt: m.editedAt } : {}),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerFileDownload(blob, `tajchat-${safeBase}-${dateTag}.json`);
    return;
  }

  const header = `Taj Chat Export — ${chatTitle}\nExported: ${new Date().toISOString()}\nMessages: ${messages.length}\n${'='.repeat(48)}\n\n`;
  const lines = messages.map((m) =>
    formatMessageSummaryLine(m, senderLookup.get(m.senderId) || 'User', lang),
  );
  const blob = new Blob([header + lines.join('\n') + '\n'], {
    type: 'text/plain;charset=utf-8',
  });
  triggerFileDownload(blob, `tajchat-${safeBase}-${dateTag}.txt`);
}
