// Reads t.me's public pages. Text comes out as PLAIN TEXT (entities decoded, so
// it may contain a literal "<"); every HTML sink must escape it with esc() from
// ./escapeHtml.

const ENTITIES: Record<string, string> = {
  lt: '<', gt: '>', quot: '"', amp: '&', nbsp: ' ', rlm: '', lrm: '',
};

// One pass, so "&amp;lt;" becomes "&lt;" and not "<".
function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi, (entity, dec, hex, name) => {
    if (name) return ENTITIES[name] ?? entity;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

export function extractTelegramText(html: string): string | null {
  const textMatch = html.match(/<div class="tgme_widget_message_text js-message_text"[^>]*>(.*?)<\/div>/s);
  if (!textMatch) return null;
  const text = decodeEntities(textMatch[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
  return text || null;
}

export interface ChannelPost {
  id: number;
  text: string;
  date: string;
}

// The posts on a channel's preview page (t.me/s/<channel>), newest first.
// A post's existence is determined by its message block id and timestamp, so
// media-only posts without a caption remain in the feed with empty text.
// Returns null when the page is not a preview: the channel is gone, private,
// or has previews turned off.
export function parseChannelPage(html: string): ChannelPost[] | null {
  const blocks = html.split('class="tgme_widget_message_wrap').slice(1);
  if (blocks.length === 0) return null;
  const posts: ChannelPost[] = [];
  for (const block of blocks) {
    const id = Number(/data-post="[^"/]+\/(\d+)"/.exec(block)?.[1]);
    const date = [...block.matchAll(/<time[^>]*datetime="([^"]+)"/g)].at(-1)?.[1];
    const text = extractTelegramText(block) ?? '';
    if (id && date) posts.push({ id, text, date });
  }
  return posts.sort((a, b) => b.id - a.id);
}
