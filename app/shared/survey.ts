/** A few questions as a page to send round, and the answers that come back as text (plan-2.1.md K351): no server and no account in between. Pure. */
export const Q_KINDS = ['words', 'one', 'some', 'score', 'number'] as const;
export type QKind = (typeof Q_KINDS)[number];
export type Question = { text: string; kind: QKind; /** For `one` and `some`. */ options: string[] };
export type Answers = { name: string; a: string[] };
export type Survey = { title: string; intro: string; qs: Question[]; got: Answers[] };
export const [QS_MOST, OPTIONS_MOST, GOT_MOST] = [30, 12, 3000];
const text = (v: unknown, most: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, most).join('') : '');
/** Between a question and its answer, so a question keeps none of its own. */
const SEP = '\uFF1A';
const clean = (v: unknown, most: number) => text(v, most).replace(/[:\uFF1A]/g, ' ').trim();
/** What several ticked options are joined by. */
const AND = ' + ';

export const emptySurvey = (): Survey => ({ title: '', intro: '', qs: [], got: [] });
export function readSurvey(v: unknown): Survey {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Survey>;
  const qs = (Array.isArray(s.qs) ? s.qs : []).slice(0, QS_MOST).flatMap((q): Question[] => {
    const words = clean(q?.text, 100);
    if (!words) return [];
    const options = [...new Set((Array.isArray(q.options) ? q.options : []).map((o) => text(o, 40).replaceAll('+', ' ').trim()).filter(Boolean))].slice(0, OPTIONS_MOST);
    const kind = Q_KINDS.includes(q.kind) ? q.kind : 'words';
    // A choice with nothing to choose from is asked in words.
    return [{ text: words, kind: (kind === 'one' || kind === 'some') && options.length < 2 ? 'words' : kind, options }];
  });
  return { title: clean(s.title, 40).replace(/[\u3010\u3011]/g, ''), intro: text(s.intro, 200), qs, got: (Array.isArray(s.got) ? s.got : []).slice(-GOT_MOST).flatMap((g) => (g && Array.isArray(g.a) ? [{ name: text(g.name, 30), a: qs.map((_, i) => text(g.a[i], 300)) }] : [])) };
}
const LETTERED = /(?:^|\s)[(\uFF08]?[A-Ha-h][.\u3001\uFF0E):\uFF1A\uFF09]\s*/;
const MARK = /^\s*(?:[-*\u2022\u00B7\u25CB\u25A1\u2610\u25CF\u25A0]|\[ ?\]|[(\uFF08]\s*[)\uFF09]|[(\uFF08]?[A-Ha-h][.\u3001\uFF0E):\uFF1A\uFF09])\s*/;
/** "□ 下午茶 □ 体检", "○ Sat ○ Sun", "[ ] Tea [ ] Coffee": boxes to tick, several on a line. */
const BOX = /[\u25A1\u2610\u25CB\u25EF\u25CF\u25A0]|\[ ?\]/;
const boxed = (l: string): string[] => l.split(new RegExp(BOX.source, 'g')).map((p) => p.trim());
const TO_PICK = /[(\uFF08\[]\s*(?:单选|多选|可多选|single|multiple|select|choose|pick|tick)[^()\uFF08\uFF09\]]*[)\uFF09\]]\s*[?\uFF1F:\uFF1A]?\s*$/i;
const NUMBER = /^\s*(?:[Qq]\s*\d{1,2}[.\u3001\uFF0E:\uFF1A)]?|\d{1,2}[.\u3001\uFF0E)\uFF09](?!\d)|[(\uFF08]\d{1,2}[)\uFF09]|[\u2460-\u2473])\s*/;
/** A whole list of questions as it was written down elsewhere (plan-2.1.md K523): the questions, what there is to choose from under each or behind it, and how each is answered. */
export function questionsIn(pasted: string): { title: string; intro: string; qs: Question[] } {
  const all = pasted.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
  // "一、" numbers the questions, unless they have figures: then it stands over a part of them.
  const HAN = /^\s*[一二三四五六七八九十]{1,3}[、.．]\s*/;
  const figured = all.filter((l) => NUMBER.test(l)).length > 1;
  const lines = figured ? all.filter((l) => !HAN.test(l)) : all.filter((l) => HAN.test(l)).length > 1 ? all.map((l) => l.replace(HAN, '1. ')) : all;
  const counted = lines.filter((l) => NUMBER.test(l)).length > 1;
  const raw: { words: string; options: string[] }[] = [];
  const before: string[] = [];
  for (const l of lines) {
    if (NUMBER.test(l) || (!MARK.test(l) && !counted)) { raw.push({ words: l.replace(NUMBER, '').trim(), options: [] }); continue; }
    if (!raw.length) { before.push(l.trim()); continue; }
    const last = raw.at(-1)!;
    // Several on one line, "A. \u732B B. \u72D7".
    const parts = boxed(l).length > 2 ? boxed(l).slice(1) : LETTERED.test(l) ? l.split(new RegExp(LETTERED.source, 'g')) : [l.replace(MARK, '')];
    // Under a question that says one is to be picked, a bare line is something to pick.
    if (MARK.test(l) || TO_PICK.test(last.words)) last.options.push(...parts); else if (!last.options.length) last.words += ` ${l.trim()}`;
  }
  // With no numbers, a first line that asks nothing over ones that do is the name of it all.
  if (!counted && raw.length > 2 && !raw[0].options.length && !/[?\uFF1F]/.test(raw[0].words) && raw.slice(1).filter((q) => q.options.length || /[?\uFF1F]/.test(q.words)).length > 1) before.push(raw.shift()!.words);
  const qs = raw.slice(0, QS_MOST).flatMap(({ words, options }): Question[] => {
    // Behind the question itself: "\u559C\u6B22\u54EA\u4E2A\uFF1FA. \u732B B. \u72D7", "Which one? (cat / dog)".
    const inline = options.length ? null : /^(.*?[?\uFF1F:\uFF1A)\uFF09]?)\s*[A\uFF21][.\u3001\uFF0E)\uFF09]\s*(.+)$/.exec(words);
    const ticked = !options.length && !inline && boxed(words).length > 2 ? boxed(words) : null;
    const slashed = options.length || inline || ticked ? null : /^(.*?)\s*[(\uFF08\[]([^()\uFF08\uFF09\[\]]+(?:\s*[/\uFF0F|]\s*[^()\uFF08\uFF09\[\]/|]+)+)[)\uFF09\]]\s*$/.exec(words);
    const all = (inline ? inline[2].split(/\s*(?:^|\s|(?<=[\u4e00-\u9fff]))[B-H\uFF22-\uFF28][.\u3001\uFF0E)\uFF09]\s*/) : ticked ? ticked.slice(1) : slashed ? slashed[2].split(/[/\uFF0F|]/) : options).map((o) => o.trim().replace(/[;\uFF1B,\uFF0C]$/, '')).filter(Boolean).slice(0, OPTIONS_MOST);
    const said = inline?.[1] ?? ticked?.[0] ?? slashed?.[1] ?? words;
    const ten = /[01]\s*(?:-|~|\u2013|\u5230|to)\s*10(?!\d)|\bout of (?:10|ten)\b/i.test(said);
    const some = /\u591A\u9009|\u53EF\u591A|\u4E0D\u5B9A\u9879|\b(?:multiple|select all|all that apply|choose any|tick all)\b/i.test(said);
    const score = !ten && /\u6253(?:\u4E2A)?\u5206|\u8BC4\u5206|\u51E0\u5206|1\s*(?:-|~|\u5230|to)\s*5|\b(?:rate|rating|out of (?:5|five))\b/i.test(said);
    const number = ten || /\u591A\u5C11(?!\u6709)|\u51E0(?:\u4E2A|\u6B21|\u5C81|\u5E74|\u5929|\u4EBA|\u5C0F\u65F6|\u676F)|\u5E74\u9F84|\b(?:how (?:many|much|old)|age)\b/i.test(said);
    const bare = said.replace(/\s*[(\uFF08\[](?:\u5355\u9009|\u591A\u9009|\u53EF\u591A\u9009|\u5FC5\u586B|\u9009\u586B|\u586B\u7A7A|\u95EE\u7B54|\u5355\u9009\u9898|\u591A\u9009\u9898|single|multiple(?: choice)?|required|optional|select all that apply|choose (?:one|any))[)\uFF09\]]\s*/gi, ' ').replace(/[\s_\uFF3F]+$/, '').trim();
    return bare ? [{ text: bare, kind: all.length > 1 ? (some ? 'some' : 'one') : score ? 'score' : number ? 'number' : 'words', options: all }] : [];
  });
  return { title: before[0] ?? '', intro: before.slice(1).join(' '), qs: readSurvey({ qs }).qs };
}
/** Written answers out of whatever was pasted: any number of them, one after another, with chat in between. */
export function answersIn(pasted: string, s: Survey): Answers[] {
  const out: Answers[] = [];
  for (const block of pasted.replace(/\r/g, '').split(`\u3010${s.title}\u3011`).slice(1)) {
    const lines = block.split('\n').map((l) => l.trim());
    const at = (n: number) => { const l = lines.find((x) => x.startsWith(`${n}. `)); return l === undefined ? null : l.slice(l.indexOf(SEP) + 1).trim(); };
    const a = s.qs.map((_, i) => at(i + 1));
    if (a.every((x) => x === null)) continue;
    out.push({ name: text(at(0), 30), a: a.map((x) => text(x ?? '', 300)) });
  }
  return out;
}
/** Those that were there with the new ones: a second one under the same name takes the place of the first. */
export function withAnswers(s: Survey, more: readonly Answers[]): Survey {
  const got = [...s.got];
  // Without names two people may well answer alike (plan-2.1.md K478): the same pile pasted again adds nothing, a second one like it in the pile counts.
  const alike = new Map<string, number>();
  for (const g of got) if (!g.name) alike.set(g.a.join('\n'), (alike.get(g.a.join('\n')) ?? 0) + 1);
  for (const m of more) {
    if (!m.name) { const k = m.a.join('\n'); const n = alike.get(k) ?? 0; if (n) alike.set(k, n - 1); else got.push(m); continue; }
    const i = got.findIndex((g) => g.name === m.name);
    if (i >= 0) got[i] = m; else got.push(m);
  }
  return { ...s, got: got.slice(-GOT_MOST) };
}
export type Summed = { q: Question; n: number; /** How many picked each, for a choice or a score. */ counts?: { what: string; n: number }[]; mean?: number; words?: { name: string; a: string }[] };
export function summed(s: Survey): Summed[] {
  return s.qs.map((q, i) => {
    const all = s.got.map((g) => ({ name: g.name, a: g.a[i] })).filter((x) => x.a);
    const base = { q, n: all.length };
    if (q.kind === 'one' || q.kind === 'some') return { ...base, counts: q.options.map((o) => ({ what: o, n: all.filter((x) => (q.kind === 'one' ? x.a === o : x.a.split(AND).includes(o))).length })) };
    const numbers = all.map((x) => Number(x.a)).filter((n) => Number.isFinite(n));
    const mean = numbers.length ? Math.round((numbers.reduce((n, x) => n + x, 0) / numbers.length) * 100) / 100 : undefined;
    if (q.kind === 'score') return { ...base, mean, counts: [1, 2, 3, 4, 5].map((v) => ({ what: String(v), n: numbers.filter((x) => x === v).length })) };
    return { ...base, ...(q.kind === 'number' ? { mean } : {}), words: all };
  });
}
export const answersCsv = (s: Survey, nameHead: string): string => [[nameHead, ...s.qs.map((q) => q.text)], ...s.got.map((g) => [g.name, ...g.a])]
  // A cell that would begin a formula is made plain words.
  .map((row) => row.map((c) => `"${(/^[=+@-]/.test(c) && Number.isNaN(Number(c)) ? `'${c}` : c).replaceAll('"', '""')}"`).join(',')).join('\r\n');

export type SurveyWords = { name: string; copy: string; copied: string; missing: string; how: string; byHand: string };
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** The page to send: it works by itself on a phone or a computer, asks for nothing over the network, and gives the answers as text to send back. */
export function surveyPage(s: Survey, w: SurveyWords, lang: string): string {
  const field = (q: Question, i: number) => {
    const id = `q${i + 1}`;
    const box = q.kind === 'words' ? `<textarea id="${id}" rows="2" maxlength="300"></textarea>`
      : q.kind === 'number' ? `<input id="${id}" type="number" step="any">`
      : (q.kind === 'score' ? ['1', '2', '3', '4', '5'] : q.options).map((o) => `<label class="pick"><input type="${q.kind === 'some' ? 'checkbox' : 'radio'}" name="${id}" value="${safe(o)}"> ${safe(o)}</label>`).join('');
    return q.kind === 'words' || q.kind === 'number' ? `<p class="q"><label for="${id}">${i + 1}. ${safe(q.text)}</label>${box}</p>` : `<fieldset class="q${q.kind === 'score' ? ' score' : ''}"><legend>${i + 1}. ${safe(q.text)}</legend>${box}</fieldset>`;
  };
  // Inside a script a "<" is written so that no question can end it.
  const js = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(s.title)}</title><style>
body { max-width: 560px; margin: 0 auto; padding: 20px 18px 60px; background: #f6f1e6; color: #2e2219; font: 17px/1.6 "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif; }
h1 { font-size: 24px; margin: 0 0 8px; } .q { margin: 22px 0 0; padding: 0; border: 0; } legend, .q > label { display: block; padding: 0; margin: 0 0 6px; font-weight: 600; }
textarea, input[type=number], input[type=text] { box-sizing: border-box; width: 100%; padding: 10px; border: 1px solid #a9957c; background: #fff; color: inherit; font: inherit; }
.pick { display: flex; gap: 10px; align-items: center; min-height: 44px; } .pick input { width: 20px; height: 20px; flex: none; } .score { display: flex; flex-wrap: wrap; gap: 0 18px; } .score legend { float: left; width: 100%; }
button { margin: 28px 0 0; width: 100%; min-height: 50px; border: 0; background: #6d4a2f; color: #fff; font: inherit; } #said { margin: 12px 0 0; } #out { margin: 12px 0 0; }
:focus-visible { outline: 3px solid #2f6f9f; outline-offset: 2px; }
</style></head><body><h1>${safe(s.title)}</h1>${s.intro ? `<p>${safe(s.intro)}</p>` : ''}
<form id="f"><p class="q"><label for="q0">${safe(w.name)}</label><input id="q0" type="text" maxlength="30"></p>${s.qs.map(field).join('')}<button type="submit">${safe(w.copy)}</button></form>
<p id="said" role="status">${safe(w.how)}</p><textarea id="out" rows="6" readonly hidden></textarea>
<script>
(function () {
  var qs = ${js(s.qs.map((q) => q.text))}, title = ${js(s.title)}, words = ${js(w)};
  var said = document.getElementById('said'), out = document.getElementById('out');
  function of(i) {
    var box = document.getElementById('q' + i);
    if (box) return box.value.replace(/\\s+/g, ' ').trim();
    var on = [], all = document.getElementsByName('q' + i);
    for (var j = 0; j < all.length; j++) if (all[j].checked) on.push(all[j].value);
    return on.join('${AND}');
  }
  document.getElementById('f').onsubmit = function (e) {
    e.preventDefault();
    var lines = ['\\u3010' + title + '\\u3011', '0. ' + words.name + '${SEP}' + of(0)], left = 0;
    for (var i = 1; i <= qs.length; i++) { var a = of(i); if (!a) left++; lines.push(i + '. ' + qs[i - 1] + '${SEP}' + a); }
    out.value = lines.join('\\n');
    out.hidden = false;
    out.select();
    function done(ok) { said.textContent = (ok ? words.copied : words.byHand) + (left ? ' ' + words.missing.replace('{n}', left) : ''); }
    function old() { try { return document.execCommand('copy'); } catch (x) { return false; } }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(out.value).then(function () { done(true); }, function () { done(old()); }); else done(old());
  };
})();
</script></body></html>`;
}
