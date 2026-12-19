import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTelegramText, parseChannelPage } from '../src/lib/telegramText.ts';

// Shape of t.me/s/<channel>, trimmed.
const post = (id, inner, date) =>
  `<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="SomeChannel/${id}">${inner}` +
  `<time class="message_video_duration">0:09</time><a><time datetime="${date}" class="time">10:00</time></a></div></div>`;
const text = t => `<div class="tgme_widget_message_text js-message_text" dir="auto">${t}</div>`;

test('posts come back newest first, including media-only posts with empty text', () => {
  const page = '<main>' +
    post(3, text('old'), '2026-12-01T10:00:00+00:00') +
    post(90, text('new'), '2026-12-10T10:00:00+00:00') +
    post(95, '<video></video>', '2026-12-10T11:00:00+00:00');
  assert.deepEqual(parseChannelPage(page), [
    { id: 95, text: '', date: '2026-12-10T11:00:00+00:00' },
    { id: 90, text: 'new', date: '2026-12-10T10:00:00+00:00' },
    { id: 3, text: 'old', date: '2026-12-01T10:00:00+00:00' },
  ]);
});

test('a message block without an id or date is ignored', () => {
  const page = '<div class="tgme_widget_message_wrap">no id or date</div>' + post(1, text('ok'), '2026-12-10T10:00:00+00:00');
  assert.deepEqual(parseChannelPage(page), [
    { id: 1, text: 'ok', date: '2026-12-10T10:00:00+00:00' },
  ]);
});

test('a reply keeps its own text, not the quoted one; nested text blocks work', () => {
  const quoted = '<div class="tgme_widget_message_text js-message_reply_text" dir="auto">quoted</div>';
  assert.equal(parseChannelPage(post(1, quoted + text('answer'), '2026-12-10T10:00:00+00:00'))[0].text, 'answer');
  assert.equal(parseChannelPage(post(1, text(text('nested')), '2026-12-10T10:00:00+00:00'))[0].text, 'nested');
});

test('a page without a preview is a failure, not an empty channel', () => {
  assert.equal(parseChannelPage('<div class="tgme_page_title">Private</div>'), null);
});

test('entities are decoded once', () => {
  assert.equal(extractTelegramText(text('a&nbsp;b&#33; &#x1F525; &rlm;c &amp;lt; &unknown; &#9999999;')), 'a b! 🔥 c &lt; &unknown; &#9999999;');
});
