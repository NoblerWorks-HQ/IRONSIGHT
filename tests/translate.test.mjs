import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createTranslator, libreTranslate, translatorFromEnv, ProviderError } from '../src/lib/translate.ts';
import { neptunText, placeName, romanize } from '../src/lib/neptunText.ts';

const MIN = 60_000;
const tick = () => new Promise(resolve => setImmediate(resolve));
console.warn = () => {};

test('each text is sent once, and Latin text never', async () => {
  let sent = 0;
  const translate = createTranslator(async t => { sent++; return `en:${t}`; });
  const both = await Promise.all([translate('Київ'), translate('Київ')]);
  assert.deepEqual(both[0], { text: 'en:Київ', ok: true });
  assert.deepEqual(both[1], both[0]);
  await translate('Київ');
  await translate('Already English');
  assert.equal(sent, 1);
});

test('a refusal stops every request, for longer each time, then recovers', async () => {
  let t = 0, sent = 0, refuse = true;
  const translate = createTranslator(async x => {
    sent++;
    if (refuse) throw new ProviderError(429);
    return `en:${x}`;
  }, { now: () => t });

  // A parallel burst that is refused counts as one refusal.
  await Promise.all(['а', 'б', 'в'].map(x => translate(x)));
  const burst = sent;
  assert.deepEqual(await translate('г'), { text: 'г', ok: false });
  assert.equal(sent, burst);

  t = 10 * MIN;
  await translate('г'); // refused again: now 20 minutes
  assert.equal(sent, burst + 1);
  t = 29 * MIN;
  await translate('г');
  assert.equal(sent, burst + 1);

  t = 30 * MIN;
  refuse = false;
  assert.deepEqual(await translate('а'), { text: 'en:а', ok: true }); // the failure was not cached
});

test('Retry-After longer than the default pause is respected', async () => {
  let t = 0, sent = 0;
  const translate = createTranslator(async () => { sent++; throw new ProviderError(429, 60 * MIN); }, { now: () => t });
  await translate('а');
  t = 59 * MIN;
  await translate('а');
  assert.equal(sent, 1);
});

test('a text the provider rejects is not retried and does not stop the others', async () => {
  let sent = 0;
  const translate = createTranslator(async x => { sent++; if (x === 'задовгий') throw new ProviderError(413); return 'ok'; });
  await translate('задовгий');
  assert.equal((await translate('задовгий')).ok, false);
  assert.equal(sent, 1);
  assert.equal((await translate('Київ')).ok, true);
});

test('urgent text does not wait in the queue', async () => {
  const started = [], release = [];
  const translate = createTranslator(x => { started.push(x); return new Promise(r => release.push(() => r('ok'))); }, { concurrency: 1 });
  const jobs = [translate('а'), translate('б'), translate('в', { urgent: true })];
  await tick();
  assert.deepEqual(started, ['а', 'в']);
  while (started.length < 3 || release.length) { release.shift()?.(); await tick(); }
  await Promise.all(jobs);
  assert.deepEqual(started, ['а', 'в', 'б']);
});

test('LibreTranslate: request shape, and a 429 is a refusal', async t => {
  const bodies = [];
  let status = 200;
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    bodies.push([req.method, req.url, JSON.parse(raw)]);
    res.writeHead(status, { 'content-type': 'application/json', 'retry-after': '30' });
    res.end(JSON.stringify(status === 200 ? { translatedText: 'Kyiv' } : { error: 'Slow down' }));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  assert.deepEqual(await translatorFromEnv({ LIBRETRANSLATE_URL: url, LIBRETRANSLATE_API_KEY: 'k' })('Київ'), { text: 'Kyiv', ok: true });
  assert.deepEqual(bodies[0], ['POST', '/translate', { q: 'Київ', source: 'auto', target: 'en', format: 'text', api_key: 'k' }]);
  status = 429;
  await assert.rejects(libreTranslate(url)('Київ'), err => err.status === 429 && err.retryAfterMs === 30_000);
});

test('TRANSLATE=off returns the original and says so', async () => {
  assert.deepEqual(await translatorFromEnv({ TRANSLATE: 'off' })('Київ'), { text: 'Київ', ok: false });
});

test('Ukrainian place names are romanized by the official rules', () => {
  const names = {
    'Київ': 'Kyiv', 'Запоріжжя': 'Zaporizhzhia', 'Згурівка': 'Zghurivka', 'Єнакієве': 'Yenakiieve',
    'Знам\'янка': 'Znamianka', 'Щастя': 'Shchastia', 'Біла Церква': 'Bila Tserkva', 'Юр’їв': 'Yuriv',
  };
  for (const [uk, en] of Object.entries(names)) assert.equal(romanize(uk), en);
  assert.equal(placeName('Дніпропетровська область'), 'Dnipropetrovsk oblast');
});

test('Neptun wording is put into English, unknown wording is left to the translator', () => {
  assert.equal(neptunText('БпЛА курсом на Синельникове. Підтверджень: 5.'), 'UAV heading for Synelnykove. Confirmations: 5.');
  assert.equal(neptunText('БпЛА — Павлоград, Дніпропетровська область. Підтверджень: 3.'), 'UAV: Pavlohrad, Dnipropetrovsk oblast. Confirmations: 3.');
  assert.equal(neptunText('Керована авіабомба'), 'Guided aerial bomb.');
  assert.equal(neptunText('Увага! Зліт МіГ-31К'), null);
  assert.equal(neptunText(''), null);
});
