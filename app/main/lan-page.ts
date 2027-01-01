import naclSource from 'tweetnacl/nacl-fast.min.js?raw';
import type { FarWord } from '../shared/farview';

/**
 * The page a paired device opens (docs/plan-1.5.md E1, E4). Plain HTML with tweetnacl inline: it takes the device's id
 * and key from the address's #fragment, keeps them in this browser, drops them from the address bar, proves the key once
 * (/pair) and then asks for what goes on in the shop (/poll), every message sealed with the key. On top, what waits for
 * an answer, with a button per option (/answer); a serious step only says to answer it at the computer. Under it, what is
 * being made now and what is finished; how it went is folded away at the bottom, in plain words (shared/farview.ts).
 */
export type LanWords = {
  /** Words that cannot wait (shared/urgent.ts). */
  urgent: Record<'title' | 'body' | 'self' | 'call' | 'where' | 'unknown' | 'talk' | 'goOn', string>;
  title: string; connected: string; pairing: string; refused: string; noKey: string;
  asks: string; serious: string; remind: string; waiting: string;
  /** E5: a device that only watches, and the slip of one that may hand in commissions, with the kinds it offers. */
  watching: string; handIn: string; want: string; kind: string; send: string; sent: string; cap: string; form: string;
  kinds: Record<string, string>;
  /** What is being made, what is finished and how it went (D36). */
  nowHead: string; nowNone: string; nowStep: string; nowJob: string; doneHead: string; logHead: string; logTimes: string; logSteps: string; far: Record<FarWord, string>;
  /** The finished works, for a device that may look at them (plan-2.1.md K229). */
  /** Photos with a slip (K244). */
  photos: string; photosN: string; photosDrop: string; photosWait: string; photosBad: string;
  /** A word to the staff at work (K234). */
  word: string; wordHint: string; wordGo: string; wordHeard: string; wordLate: string; wordTo: string;
  /** Files sent to the computer (K313). */
  files: string; filesHint: string; filesGoing: string; filesDone: string; filesKind: string; filesSize: string;
  /** The notes on the board (K312). */
  notes: string; school: string; pills: string; pillsNone: string; pillTake: string; pillTaken: string; pillUndo: string; pillNot: string; offline: string; lost: string; homeEmpty: string; homeKeep: string; pickups: string; pickupsNone: string; pickupTake: string; pickupCall: string; pickupText: string; notesNone: string; noteHint: string; noteAdd: string; noteTick: string;
  /** What is on today, above them (K335). */
  todayPlan: string; todayHabits: string; todayBuy: string;
  /** The rest of the day's sheet (K402). */
  todayDated: string; todayMeals: string; todayChores: string; todayWater: string; todayGlass: string; todayLess: string; todayNumbers: string; todayKeep: string; asNote: string;
  works: string; worksNone: string; looking: string; noPicture: string; back: string;
  /** One of them kept on the phone (D43). */
  keep: string; keepKinds: Record<string, string>; keepMaking: string; keepDone: string; keepGone: string; keepSize: string; keepOff: string;
  /** Something to change in one of them (K277). */
  change: string; changeHint: string; changeGo: string; changeSent: string; /** The staff are at it already: this comes after (D48). */ changeNext: string;
  /** A finished one opened from where it says so (D48). */
  seeIt: string;
  /** Opened inside a chat app, which keeps no files (D48). */
  inChat: string; inChatGo: string; keepChat: string;
};

const ENGLISH: LanWords = {
  urgent: {
    title: 'Get emergency help now',
    body: 'This may not be able to wait. Call first, and do not wait for the shop’s answer.',
    self: 'Somebody may be in danger right now. Get help first, and do not wait for the shop’s answer.',
    call: 'Call {n}',
    where: 'Going by this computer’s region, that is the emergency number for {place}. If you are somewhere else, call the one there.',
    unknown: 'The shop does not know where you are, so it names no number. Call your local emergency number now, or get somebody near you to help.',
    talk: 'To talk to somebody, call {n}.',
    goOn: 'Nobody is in danger now, hand it in',
  },
  title: 'Lamplight Nook',
  connected: 'Connected to the shop.',
  pairing: 'Pairing…',
  refused: 'The shop does not know this device any more. Pair it again on the computer.',
  noKey: 'Open this page from the QR code on the computer.',
  asks: 'Waiting for you',
  serious: 'Answer this one at the computer.',
  remind: 'While this page is open, it tells you when something is asked. Closed, it cannot.',
  waiting: 'A question for you',
  watching: 'This device only watches. The owner answers at the computer.',
  handIn: 'Hand in a commission',
  want: 'What would you like made?',
  kind: 'What kind of work',
  send: 'Hand it in',
  sent: 'Handed in. It waits its turn in the shop; the owner sees the result on the computer.',
  cap: 'Your limit for this month is reached, so the shop cannot take it.',
  form: 'Say what you would like made.',
  kinds: { page: 'A web page' },
  photos: 'Add photos (up to 4)',
  photosN: 'Photos to go with it: {n}',
  photosDrop: 'Take them off',
  photosWait: 'Sending the photos…',
  photosBad: 'One of the photos could not be read.',
  word: 'Say something to the staff',
  wordHint: 'For example: add a total at the bottom',
  wordGo: 'Tell them',
  wordHeard: 'They heard you.',
  wordLate: 'That one has just wrapped up.',
  wordTo: 'Which commission',
  files: 'Send files to the computer',
  filesHint: 'Photos, PDF, Office files and text, 20 MB each.',
  filesGoing: 'Sending {name}…',
  filesDone: 'Sent: {n}.',
  filesKind: 'Not of a kind that can go: {name}',
  filesSize: 'Larger than 20 MB: {name}',
  notes: 'Notes on the board', school: 'Homework and school bag', pills: 'Medicines today', pillsNone: 'Nothing to take today.', pillTake: 'Taken', pillTaken: 'Taken at {when}', pillUndo: 'Tapped by mistake', pillNot: 'Not ticked yet',
  offline: 'The shop’s computer cannot be reached. Is it on, and is this phone on the home Wi-Fi?', lost: 'The computer was not reached. Once it is, this page puts itself right: look whether it is ticked.', homeEmpty: 'There is nothing here for you yet. Ask whoever set up the computer to choose it in the settings.', homeKeep: 'Put this page on your phone’s home screen, and next time one tap opens it.', pickups: 'Who comes for what', pickupsNone: 'Nobody comes today or tomorrow.', pickupTake: 'Picked up', pickupCall: 'Call', pickupText: 'Text them',
  notesNone: 'Nothing on the board.',
  noteHint: 'Write something down',
  noteAdd: 'Put it up',
  noteTick: 'Done',
  todayPlan: 'Today',
  todayHabits: 'Habits', todayBuy: 'Things to buy', todayDated: 'On this day', todayMeals: 'Meals', todayChores: 'Due round the house', todayWater: 'Water, {n} of {goal}', todayGlass: 'One glass more', todayLess: 'One glass less', todayNumbers: 'Numbers of the day', todayKeep: 'Note it', asNote: 'As a note',
  nowHead: 'Being made now', nowNone: 'Nothing is being made right now.', nowStep: 'Step {n} of {total}', nowJob: 'A commission', doneHead: 'Just finished', logHead: 'See how it went', logTimes: '{n} times', logSteps: '{n} steps',
  far: { start: 'Just started', plan: 'Working out what to do first', think: 'Thinking it over', look: 'Looking at the material', write: 'Writing', change: 'Making changes', try: 'Working on it', search: 'Looking things up', help: 'Asked a colleague to help', back: 'The colleague is back', wait: 'This step takes a while, still waiting', ask: 'Waiting for an answer', decided: 'Got the answer', again: 'That did not work, trying again', net: 'Trouble with the network, trying again', done: 'Finished', failed: 'Did not work out', stopped: 'Called off', busy: 'Busy', make: 'At work on it' },
  works: 'Finished works',
  worksNone: 'Nothing here yet.',
  looking: 'Fetching it…',
  noPicture: 'There is no picture of this one.',
  keep: 'Keep it on this phone',
  keepKinds: { pdf: 'PDF', page: 'Web page', long: 'Tall picture', file: 'As it is', zip: 'Zip' },
  keepMaking: 'Getting it ready…',
  keepDone: 'Saved as {name}, {size}. It is with your downloads.',
  keepGone: 'It is no longer there.',
  keepSize: 'It is too large to send this way.',
  keepOff: 'To keep it on this phone, allow that for this phone in the settings on the computer.',
  back: 'Back to the list',
  change: 'Have something changed',
  changeHint: 'For example: the date in the heading is wrong, it is the 14th',
  changeGo: 'Send it back',
  changeSent: 'Sent back. The staff will change it when its turn comes.',
  changeNext: 'Got it. The staff are working on this one, and will change it as soon as that is done.',
  seeIt: 'See it',
  inChat: 'This page is open inside a chat app, which usually cannot save files to the phone. Choose “Open in browser” in its menu at the top right.',
  inChatGo: 'Use it here anyway',
  keepChat: 'A chat app usually cannot save files. To keep this one, make a new pairing code in the settings on the computer and scan it with the phone’s own camera.',
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The shop's paper and ink, as in the app's cards. The two icons are drawn here, a tick and a cross.
const STYLE = `
body{font:16px/1.5 system-ui,sans-serif;margin:0;padding:16px;background:#f6ecd8;color:#3b2a1e}
h1{font-size:24px;margin:0 0 8px}h2{font-size:17px;margin:16px 0 8px}
#state{font-weight:600;margin:0 0 4px}.remind{font-size:13px;color:#7a6450;margin:0}
#asks{list-style:none;padding:0;margin:0}
#asks li{background:#fbf5e8;border:2px solid #8a6a4a;border-radius:6px;padding:12px;margin:0 0 10px}
#asks .why{font-size:14px;color:#6a5440;margin:4px 0 0}#asks .here{font-size:14px;font-weight:600;color:#8a3a2a;margin:8px 0 0}
#asks .buttons{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#asks .own{display:flex;gap:8px;margin-top:8px}
#asks .own input{flex:1;min-width:0;font:inherit;padding:8px}
#asks .what{white-space:pre-line}
#asks button{font:inherit;min-height:44px;padding:6px 14px;border:2px solid #8a6a4a;border-radius:6px;background:#f6ecd8;color:#3b2a1e;display:inline-flex;align-items:center;gap:6px}
#asks button.allow{background:#e3ecd2}#asks button.deny{background:#f1dcd2}#asks button:disabled{opacity:.5}
#asks svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.5;fill:none;stroke-linecap:round;stroke-linejoin:round}
#now{max-width:560px;margin:12px 0 0}#now p{margin:0}#now ul,#events ul{list-style:none;padding:0;margin:0}
#now-list li{background:#fbf5e8;border:2px solid #8a6a4a;border-radius:6px;padding:12px;margin:0 0 8px}#now b,#now-done span{overflow-wrap:anywhere}#now-list b{display:block}#now small,#events small{color:#6a5440;font-size:14px}
#now-done li{display:flex;gap:10px;align-items:baseline;padding:8px 0;border-bottom:1px solid #e0cfae}#now-done span{flex:1;min-width:0}#now-done svg{flex:none;align-self:center;width:18px;height:18px;stroke:#4f6b2e;stroke-width:2.5;fill:none;stroke-linecap:round;stroke-linejoin:round}#now-done li[data-how=failed] svg,#now-done li[data-how=stopped] svg{stroke:#8a3a2a}
#events{max-width:560px;margin:16px 0 0}#events summary{min-height:44px;line-height:44px;cursor:pointer}#events>summary{font-weight:600}#events h3{font-size:15px;margin:12px 0 4px;overflow-wrap:anywhere}#events li{padding:0;border-bottom:1px solid #e0cfae}#events li>div{min-height:44px;line-height:44px}#events li p{font-size:14px;color:#6a5440;margin:0 0 8px 16px;overflow-wrap:anywhere;white-space:pre-line}
#hand-in{background:#fbf5e8;border:2px solid #8a6a4a;border-radius:6px;padding:12px;margin:12px 0 0;max-width:560px}
#hand-in h2{margin-top:0}#hand-in label{display:block;font-size:14px;margin:8px 0 4px}#hand-in textarea,#hand-in select{font:inherit;width:100%;box-sizing:border-box;border:1px solid #8a6a4a;border-radius:4px;background:#fffdf7;padding:6px}
#hand-in input[type=file]{font:inherit;max-width:100%}#hand-in p{font-size:14px;margin:6px 0 0}#hand-in textarea{min-height:88px}#hand-in button{font:inherit;min-height:44px;margin-top:10px;padding:6px 16px;border:2px solid #8a6a4a;border-radius:6px;background:#e3ecd2;color:#3b2a1e}
#said{font-size:14px;margin:8px 0 0}
#word{background:#fbf5e8;border:2px solid #8a6a4a;border-radius:6px;padding:12px;margin:12px 0 0;max-width:560px}#word h2{margin-top:0}#word label{display:block;font-size:14px;margin:8px 0 4px}
#word textarea,#word select{font:inherit;width:100%;box-sizing:border-box;border:1px solid #8a6a4a;border-radius:4px;background:#fffdf7;padding:6px}#word textarea{min-height:66px;margin-top:8px}
.urgent{border:3px solid #c8322b;background:#fff;color:#111;padding:12px;font-size:16px}.urgent b{display:block;color:#c8322b;font-size:19px}.urgent a{display:block;min-height:44px;padding:10px 12px;margin:10px 0;text-align:center;border:2px solid #c8322b;border-radius:6px;color:#c8322b;box-sizing:border-box}.urgent a.call{background:#c8322b;color:#fff;font-size:24px;font-weight:bold}
#word button{font:inherit;min-height:44px;margin-top:10px;padding:6px 16px;border:2px solid #8a6a4a;border-radius:6px;background:#f6ecd8;color:#3b2a1e}#word p{font-size:14px;margin:8px 0 0}
#files{background:#fbf5e8;border:2px solid #8a6a4a;border-radius:6px;padding:12px;margin:12px 0 0;max-width:560px}#files label{display:block;font-weight:600;margin:0 0 8px}#files input{font:inherit;max-width:100%}#files p{font-size:14px;margin:8px 0 0;white-space:pre-line}
#notes{margin:12px 0 0;max-width:560px}#notes-today h3{font-size:15px;margin:12px 0 4px}#notes-today label{display:flex;gap:10px;align-items:center;min-height:44px;overflow-wrap:anywhere}#notes-today input[type=number]{width:88px;height:40px;margin-right:6px}#notes-today p{margin:4px 0}#notes-today form{margin:6px 0}#notes-today form.pair{flex-wrap:wrap}#notes-today form.pair>span:first-child{flex:1 0 100%}#notes-today form.pair>input{box-sizing:border-box;flex:1 1 76px;min-width:76px}#notes-today form.pair>button{white-space:nowrap}#notes button,#notes input{font:inherit;min-height:44px;padding:6px 14px;border:2px solid #8a6a4a;border-radius:6px;background:#fbf5e8;color:#3b2a1e}#notes ul{list-style:none;padding:0;margin:8px 0}#notes li{display:flex;gap:10px;align-items:center;margin:0 0 6px}#notes li span{flex:1;min-width:0;overflow-wrap:anywhere}#notes small{color:#7a6450}#notes form[hidden]{display:none}body.home{font-size:20px}body.home h1{font-size:28px}body.home .remind,body.home #now,body.home #events,body.home #notes-open{display:none}#home-day{display:none;font-size:22px;font-weight:600;margin:0 0 4px}body.home #home-day{display:block}#home-keep{display:none;color:#6a5440;margin:24px 0 0}body.home #home-keep{display:block;font-size:17px}body.home #notes-today h3{font-size:22px;margin:20px 0 6px}body.home #notes-today label{min-height:56px}body.home #notes input[type=checkbox]{width:30px;height:30px}body.home #notes small,body.home #notes .when{font-size:18px}body.home #notes button{min-height:56px}body.home #state{font-size:17px;font-weight:400}body.home #state.off{font-size:20px;font-weight:600}#state.off{color:#8a3a2a}
#notes .pill{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #e0cfae}#notes .pill span{flex:1;min-width:0;overflow-wrap:anywhere}#notes .pill small{display:block}#notes .pill .go{flex:none;min-width:96px;background:#e3ecd2;font-weight:600}#notes .pill .undo{flex:none;border:0;background:none;padding:6px 0;text-decoration:underline;font-weight:400;font-size:15px}body.home #notes .pill .undo{font-size:17px;max-width:34%}#notes .pill[data-taken] b{color:#4f6b2e}#notes .when{color:#6a5440;font-size:14px}#notes .pickup{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #e0cfae}#notes .pickup span{flex:1;min-width:0;overflow-wrap:anywhere}#notes .pickup small{display:block}#notes .reach{display:inline-block;min-height:44px;line-height:44px;margin-right:20px;color:#6a3f1f}#notes .pickup button{flex:none;max-width:45%}#notes .pickup button[data-sure]{background:#e3ecd2}#notes form{display:flex;gap:8px;align-items:center}#notes input{flex:1;min-width:0;background:#fffdf7}#notes input[type=checkbox]{flex:none;min-height:0;width:22px;height:22px;margin:0}#notes-ask{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 0}#notes-today>button{margin-right:8px}
#works{margin:12px 0 0;max-width:560px}#works button{font:inherit;min-height:44px;padding:6px 14px;border:2px solid #8a6a4a;border-radius:6px;background:#fbf5e8;color:#3b2a1e}
#works ul{list-style:none;padding:0;margin:8px 0 0}#works li{margin:0 0 6px}#works li button{width:100%;text-align:left}#works small{color:#7a6450}
#now-done button,#in-chat{font:inherit;min-height:44px;padding:6px 14px;border:2px solid #8a6a4a;border-radius:6px;background:#fbf5e8;color:#3b2a1e}#now-done button{flex:none;align-self:center}#works .keep-chat{display:block;margin:0 0 8px}#works .keep-box{margin:12px 0}#works .keep-box p{margin:0 0 6px}#works .keep-box button{margin:0 8px 8px 0}#works .change-box{display:block;width:100%;box-sizing:border-box;font:inherit;padding:8px;margin:6px 0}#works img{display:block;width:100%;height:auto;margin:10px 0 0;border:1px solid #8a6a4a}`;

export function lanPage(words: LanWords = ENGLISH): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(words.title)}</title>
<style>${STYLE}</style>
</head><body><h1>${escape(words.title)}</h1><p id="home-day"></p><p id="state" role="status"></p><p class="remind">${escape(words.remind)}</p>
<section id="asking" hidden><h2>${escape(words.asks)}</h2><ul id="asks"></ul></section>
<section id="now" hidden><h2>${escape(words.nowHead)}</h2><p id="now-none">${escape(words.nowNone)}</p><ul id="now-list"></ul><div id="now-over" hidden><h2>${escape(words.doneHead)}</h2><ul id="now-done"></ul></div></section>
<form id="hand-in" hidden><h2>${escape(words.handIn)}</h2>
<label for="want">${escape(words.want)}</label><textarea id="want" maxlength="2000"></textarea>
<label for="kind">${escape(words.kind)}</label><select id="kind">${Object.entries(words.kinds).map(([id, label]) => `<option value="${escape(id)}">${escape(label)}</option>`).join('')}</select>
<label for="photos">${escape(words.photos)}</label><input type="file" id="photos" accept="image/*" multiple><p id="photos-said" role="status"></p><button type="button" id="photos-drop" hidden>${escape(words.photosDrop)}</button>
<button type="submit" id="send">${escape(words.send)}</button><p id="said" role="status"></p></form>
<form id="word" hidden><h2>${escape(words.word)}</h2>
<label for="word-to">${escape(words.wordTo)}</label><select id="word-to"></select>
<textarea id="word-text" maxlength="500" placeholder="${escape(words.wordHint)}" aria-label="${escape(words.word)}"></textarea>
<button type="submit">${escape(words.wordGo)}</button><p id="word-said" role="status"></p></form>
<section id="files" hidden><label for="files-in">${escape(words.files)}</label><input type="file" id="files-in" multiple><p id="files-said" role="status">${escape(words.filesHint)}</p></section>
<section id="notes" hidden><button type="button" id="notes-open" aria-expanded="false">${escape(words.notes)}</button><div id="notes-body" aria-live="polite" hidden><div id="notes-today"></div><ul id="notes-list"></ul><form id="notes-form"><input id="notes-text" maxlength="200" placeholder="${escape(words.noteHint)}" aria-label="${escape(words.noteHint)}"><button type="submit">${escape(words.noteAdd)}</button></form><div id="notes-ask" role="status"></div></div></section>
<section id="works" hidden><button type="button" id="works-open" aria-expanded="false">${escape(words.works)}</button><div id="works-body" aria-live="polite"></div></section>
<p id="home-keep">${escape(words.homeKeep)}</p>
<details id="events" hidden><summary>${escape(words.logHead)}</summary><div id="events-jobs"></div></details>
<script>${naclSource}</script>
<script>
(function () {
  var W = ${JSON.stringify(words)};
  var ICON = {
    allow: '<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg>',
    deny: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };
  var state = document.getElementById('state');
  var asking = document.getElementById('asking'), asks = document.getElementById('asks');
  var p = new URLSearchParams(location.hash.slice(1));
  // A code scanned with a chat app opens in there, and works once: said before it is used up, while the page can still go to the browser (D48).
  var inChat = /MicroMessenger|\\bQQ\\//i.test(navigator.userAgent);
  if (p.get('d') && p.get('k') && inChat && !sessionStorage.getItem('nook-here')) {
    state.textContent = W.inChat;
    var here = document.createElement('button');
    here.type = 'button'; here.id = 'in-chat'; here.textContent = W.inChatGo;
    here.onclick = function () { sessionStorage.setItem('nook-here', '1'); location.reload(); };
    state.after(here);
    return;
  }
  if (p.get('d') && p.get('k')) {
    localStorage.setItem('nook', JSON.stringify({ id: p.get('d'), key: p.get('k'), c: 0, paired: false }));
    history.replaceState(null, '', location.pathname);
  }
  var me = JSON.parse(localStorage.getItem('nook') || 'null');
  if (!me) { state.textContent = W.noKey; return; }
  var key = Uint8Array.from(atob(me.key), function (c) { return c.charCodeAt(0); });
  var b64 = function (u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  var unb64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  function seal(msg) {
    me.c += 1; localStorage.setItem('nook', JSON.stringify(me));
    msg.c = me.c;
    var n = nacl.randomBytes(24);
    return JSON.stringify({ id: me.id, n: b64(n), b: b64(nacl.secretbox(new TextEncoder().encode(JSON.stringify(msg)), n, key)) });
  }
  function unseal(text) {
    var o = JSON.parse(text);
    return JSON.parse(new TextDecoder().decode(nacl.secretbox.open(unb64(o.b), unb64(o.n), key)));
  }
  function post(path, msg) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: seal(msg) }).then(function (r) {
      if (!r.ok) throw r.status;
      return r.text().then(unseal);
    });
  }
  // Words that cannot wait: whom to call, large and ready to be touched, before anything is handed on. calm: said to be about nobody in danger.
  var calm = null;
  function urgent(where, r, goOn) {
    var box = line('div', 'urgent', ''), U = W.urgent, h = r.help;
    box.setAttribute('role', 'alert');
    box.appendChild(line('b', '', U.title));
    function call(cls, text, n) { var a = line('a', cls, text.replace('{n}', n)); a.href = 'tel:' + n.replace(/ /g, ''); box.appendChild(a); }
    if (h) call('call', U.call, h.call);
    box.appendChild(line('p', '', U[r.kind]));
    box.appendChild(line('p', '', h ? U.where.replace('{place}', h.place) : U.unknown));
    if (h && h.talk && r.kind === 'self') call('talk', U.talk, h.talk);
    var go = line('button', 'plain', U.goOn); go.type = 'button'; go.onclick = goOn;
    box.appendChild(go);
    where.textContent = ''; where.appendChild(box);
    box.scrollIntoView({ block: 'center' });
  }
  function line(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }

  // What is being made, what is finished, and how it went (D36). Drawn again only when something changed; what was opened stays open.
  var viewed = '', opened = {};
  var clock = function (t) { var d = new Date(t), at = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }); return d.toDateString() === new Date().toDateString() ? at : d.toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + at; };
  function showView(v) {
    if (JSON.stringify(v) === viewed) return;
    viewed = JSON.stringify(v);
    var nowList = document.getElementById('now-list'), doneList = document.getElementById('now-done'), jobs = document.getElementById('events-jobs');
    document.getElementById('now').hidden = false;
    document.getElementById('now-none').hidden = v.now.length > 0;
    nowList.textContent = ''; doneList.textContent = ''; jobs.textContent = '';
    v.now.forEach(function (x) {
      var li = document.createElement('li'), s = x.step;
      li.appendChild(line('b', '', x.title || W.nowJob));
      li.appendChild(line('div', '', W.far[x.word]));
      if (s) li.appendChild(line('small', '', W.nowStep.replace('{n}', s.n).replace('{total}', s.total) + (s.text ? ' \\u00B7 ' + s.text : '')));
      nowList.appendChild(li);
    });
    document.getElementById('now-over').hidden = !v.done.length;
    v.done.forEach(function (x) {
      var li = document.createElement('li');
      li.dataset.how = x.how;
      li.innerHTML = ICON[x.how === 'done' ? 'allow' : 'deny'];
      li.appendChild(line('span', '', x.title || W.nowJob));
      li.appendChild(line('small', '', W.far[x.how] + ' ' + clock(x.t)));
      if (x.work) {
        var see = line('button', '', W.seeIt);
        see.type = 'button'; see.setAttribute('aria-label', W.seeIt + ': ' + x.work.title);
        see.onclick = function () { worksOpen.setAttribute('aria-expanded', 'true'); look(x.work); works.scrollIntoView({ block: 'start' }); };
        li.appendChild(see);
      }
      doneList.appendChild(li);
    });
    document.getElementById('events').hidden = !v.log.length;
    v.log.forEach(function (j) {
      jobs.appendChild(line('h3', '', j.title || W.nowJob));
      var ul = document.createElement('ul');
      j.lines.forEach(function (x) {
        var li = document.createElement('li'), key = j.run + '|' + x.since + '|' + x.word, own = document.createElement(x.more.length ? 'details' : 'div'), head = x.more.length ? own.appendChild(document.createElement('summary')) : own;
        head.appendChild(document.createTextNode(W.far[x.word] + ' '));
        head.appendChild(line('small', '', (x.n > 1 ? (x.word === 'make' ? W.logSteps : W.logTimes).replace('{n}', x.n) + ' \\u00B7 ' : '') + clock(x.t)));
        if (x.more.length) {
          own.open = !!opened[key];
          own.ontoggle = function () { opened[key] = own.open; };
          own.appendChild(line('p', '', x.more.join('\\n')));
        }
        li.appendChild(own); ul.appendChild(li);
      });
      jobs.appendChild(ul);
    });
  }

  // What waits for an answer. A new one changes the tab's title and, where the phone can, buzzes once:
  // a page on the home network may not show notifications, which need HTTPS.
  var seen = {};
  var typed = {};
  function showAsks(all) {
    var fresh = false;
    asks.textContent = '';
    all.forEach(function (a) {
      if (!seen[a.id]) { seen[a.id] = true; fresh = true; }
      var li = document.createElement('li');
      li.dataset.ask = a.id;
      li.dataset.kind = a.kind;
      li.appendChild(line('div', 'what', a.title));
      if (a.reason) li.appendChild(line('p', 'why', a.reason));
      if (a.kind === 'serious') { li.appendChild(line('p', 'here', W.serious)); asks.appendChild(li); return; }
      // Only watching: the shop would refuse the answer, so there is nothing to press (E5).
      if (role === 'watch') { li.appendChild(line('p', 'here', W.watching)); asks.appendChild(li); return; }
      var row = document.createElement('div');
      row.className = 'buttons';
      a.options.forEach(function (o) {
        var b = document.createElement('button');
        b.dataset.choice = o.id;
        if (ICON[o.id]) { b.className = o.id; b.innerHTML = ICON[o.id]; }
        b.appendChild(document.createTextNode(o.label));
        b.onclick = function () {
          row.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          post('/answer', { id: a.id, choice: o.id }).then(function () { li.remove(); if (!asks.children.length) asking.hidden = true; },
            function () { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); });
        };
        row.appendChild(b);
      });
      li.appendChild(row);
      // In one's own words from the phone too (plan-2.1.md K193); what is half typed stays when the list is drawn again.
      if (a.kind === 'question') {
        var own = document.createElement('form');
        var words = document.createElement('input');
        words.type = 'text'; words.maxLength = 500; words.placeholder = W.own; words.setAttribute('aria-label', W.own); words.value = typed[a.id] || '';
        words.oninput = function () { typed[a.id] = words.value; };
        var go = document.createElement('button');
        go.textContent = W.ownGo;
        own.className = 'own';
        own.appendChild(words); own.appendChild(go);
        own.onsubmit = function (e) {
          e.preventDefault();
          if (!words.value.trim()) return;
          go.disabled = true;
          post('/answer', { id: a.id, choice: 'own:' + words.value.trim() }).then(function () { delete typed[a.id]; li.remove(); if (!asks.children.length) asking.hidden = true; }, function () { go.disabled = false; });
        };
        li.appendChild(own);
      }
      asks.appendChild(li);
    });
    asking.hidden = all.length === 0;
    document.title = all.length ? W.waiting + ' · ' + W.title : W.title;
    if (fresh && navigator.vibrate) navigator.vibrate(200);
  }

  // The slip of a device that may hand in commissions (E5). The shop decides what it takes; this only says how it went.
  var role = '', form = document.getElementById('hand-in'), said = document.getElementById('said');
  // Photos to go with it (K244), made smaller here and without where they were taken: a canvas keeps only the picture.
  var photos = [], picks = document.getElementById('photos'), photosSaid = document.getElementById('photos-said'), photosDrop = document.getElementById('photos-drop'), sending = false;
  function showPhotos(bad) {
    photosSaid.textContent = (photos.length ? W.photosN.replace('{n}', photos.length) : '') + (bad ? ' ' + W.photosBad : '');
    photosDrop.hidden = !photos.length;
  }
  photosDrop.onclick = function () { photos = []; picks.value = ''; showPhotos(false); };
  picks.onchange = function () {
    var files = Array.prototype.slice.call(picks.files, 0, 4 - photos.length), bad = false;
    files.reduce(function (before, file) {
      return before.then(function () { return createImageBitmap(file); }).then(function (img) {
        var k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        photos.push(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
      }).catch(function () { bad = true; });
    }, Promise.resolve()).then(function () { picks.value = ''; showPhotos(bad); });
  };
  form.onsubmit = function (e) {
    e.preventDefault();
    var want = document.getElementById('want'), send = document.getElementById('send');
    send.disabled = true;
    // Messages are numbered: nothing else goes while a large one is on its way, or it would come too late to count.
    sending = photos.length > 0;
    if (sending) said.textContent = W.photosWait;
    var nobody = calm === want.value;
    post('/commission', { want: want.value, template: document.getElementById('kind').value, photos: photos, nobody: nobody }).then(function (r) {
      send.disabled = false; sending = false;
      if (r.why === 'urgent') return urgent(said, r, function () { calm = want.value; send.click(); });
      said.textContent = r.ok ? (r.quiet ? W.sentQuiet : W.sent) : r.why === 'cap' ? W.cap : W.form;
      if (r.ok) { want.value = ''; photos = []; showPhotos(false); }
    }, function () { send.disabled = false; sending = false; said.textContent = W.refused; });
  };

  // A word to the staff at work (K234). The list is drawn again only when it changes, so the one picked stays picked.
  var word = document.getElementById('word'), wordTo = document.getElementById('word-to'), wordText = document.getElementById('word-text'), wordSaid = document.getElementById('word-said'), under = '';
  function showRunning(list) {
    word.hidden = !list.length && !wordText.value;
    if (JSON.stringify(list) === under) return;
    under = JSON.stringify(list);
    var was = wordTo.value;
    wordTo.textContent = '';
    list.forEach(function (r) { var o = line('option', '', r.title); o.value = r.run; wordTo.appendChild(o); });
    if (list.some(function (r) { return r.run === was; })) wordTo.value = was;
  }
  word.onsubmit = function (e) {
    e.preventDefault();
    if (!wordText.value.trim()) return;
    post('/word', { run: wordTo.value, text: wordText.value, nobody: calm === wordText.value }).then(function (r) {
      if (r.why === 'urgent') return urgent(wordSaid, r, function () { calm = wordText.value; word.requestSubmit(); });
      wordSaid.textContent = r.ok ? W.wordHeard : W.wordLate;
      if (r.ok) wordText.value = '';
    }, function () { wordSaid.textContent = W.refused; });
  };

  // Files sent over one after the other (K313). Nothing else goes meanwhile, for the messages are numbered.
  var files = document.getElementById('files'), filesIn = document.getElementById('files-in'), filesSaid = document.getElementById('files-said');
  filesIn.onchange = function () {
    var list = Array.prototype.slice.call(filesIn.files), n = 0, bad = [];
    filesIn.disabled = sending = true;
    list.reduce(function (before, file) {
      return before.then(function () {
        filesSaid.textContent = W.filesGoing.replace('{name}', file.name);
        if (file.size > 20 * 1024 * 1024) { bad.push(W.filesSize.replace('{name}', file.name)); return; }
        return new Promise(function (done, no) { var r = new FileReader(); r.onload = function () { done(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(file); })
          .then(function (data) { return post('/file', { name: file.name, data: data }); })
          .then(function (r) { if (r.ok) n++; else bad.push((r.why === 'size' ? W.filesSize : W.filesKind).replace('{name}', file.name)); });
      });
    }, Promise.resolve()).then(function () { filesSaid.textContent = [W.filesDone.replace('{n}', n)].concat(bad).join('\\n'); }, function () { filesSaid.textContent = W.refused; })
      .then(function () { filesIn.disabled = sending = false; filesIn.value = ''; });
  };

  // The notes on the board, for a device the owner lets see them (K312).
  var notes = document.getElementById('notes'), notesOpen = document.getElementById('notes-open'), notesBody = document.getElementById('notes-body'), notesList = document.getElementById('notes-list'), notesText = document.getElementById('notes-text');
  // Today's plan and habits, each with a box to tick (K335).
  var todayBox = document.getElementById('notes-today'), notesAsk = document.getElementById('notes-ask');
  function todayPart(title, rows, words, msg) {
    if (!rows.length) return;
    todayBox.appendChild(line('h3', '', title));
    rows.forEach(function (x) {
      var label = document.createElement('label'), box = document.createElement('input');
      box.type = 'checkbox'; box.checked = x.done;
      box.onchange = function () { box.disabled = true; var m = msg(x); m.done = box.checked; askNotes(m); };
      label.appendChild(box); label.appendChild(line('span', '', words(x))); todayBox.appendChild(label);
    });
  }
  // Somebody's own medicines (D39): what is ticked says when, and the day goes along, so that yesterday's page ticks nothing.
  function showPills(p) {
    if (!p) return;
    todayBox.appendChild(line('h3', '', W.pills));
    if (!p.list.length) todayBox.appendChild(line('p', '', W.pillsNone));
    p.list.forEach(function (x) {
      var row = line('div', 'pill', ''), words = line('span', '', ''), b = line('button', x.when ? 'undo' : 'go', x.when ? W.pillUndo : W.pillTake);
      words.appendChild(line('b', '', x.at + ' ' + x.name));
      if (x.dose) words.appendChild(line('small', '', x.dose));
      words.appendChild(line('small', '', x.when ? W.pillTaken.replace('{when}', x.when) : W.pillNot));
      if (x.when) row.dataset.taken = '1';
      b.type = 'button'; b.setAttribute('aria-label', b.textContent + ': ' + x.at + ' ' + x.name);
      b.onclick = function () { b.disabled = true; askNotes({ pill: x.id, at: x.at, day: p.day, done: !x.when }); };
      row.appendChild(words); row.appendChild(b); todayBox.appendChild(row);
    });
  }
  // Handed over at the counter (D37): asked once more, with the money still to ask for, since it goes into the accounts.
  function showPickups(groups) {
    if (!can.bookings) return;
    if (notesOpen.textContent !== W.pickups) todayBox.appendChild(line('h3', '', W.pickups));
    if (!groups.length) todayBox.appendChild(line('p', '', W.pickupsNone));
    groups.forEach(function (g) {
      todayBox.appendChild(line('p', 'when', g.title));
      g.list.forEach(function (x) {
        var row = line('div', 'pickup', ''), words = line('span', '', x.name), b = line('button', '', W.pickupTake);
        if (x.small) words.appendChild(line('small', '', x.small));
        // What to say stands ready in the phone's own messages; sending it is up to whoever holds the phone (D40).
        if (x.tel) [['tel:' + x.tel, W.pickupCall], ['sms:' + x.tel + '?&body=' + encodeURIComponent(x.words), W.pickupText]].forEach(function (l) {
          var a = line('a', 'reach', l[1]); a.href = l[0]; a.setAttribute('aria-label', l[1] + ': ' + x.name); words.appendChild(a);
        });
        b.type = 'button'; b.setAttribute('aria-label', W.pickupTake + ': ' + x.name);
        b.onclick = function () {
          if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = x.take; b.setAttribute('aria-label', x.take + ': ' + x.name); return; }
          b.disabled = true; askNotes({ pickup: x.id });
        };
        row.appendChild(words); row.appendChild(b); todayBox.appendChild(row);
      });
    });
  }
  function todayMore(t) {
    if ((t.meals || []).length) { todayBox.appendChild(line('h3', '', W.todayMeals)); t.meals.forEach(function (x) { todayBox.appendChild(line('p', '', x)); }); }
    if (t.dated.length) { todayBox.appendChild(line('h3', '', W.todayDated)); t.dated.forEach(function (x) { todayBox.appendChild(line('p', '', x)); }); }
    todayPart(W.todayChores, t.chores, function (x) { return x.name; }, function (x) { return { chore: x.id }; });
    if (t.water) {
      todayBox.appendChild(line('h3', '', W.todayWater.replace('{n}', t.water.n).replace('{goal}', t.water.goal)));
      [[-1, '\u2212', W.todayLess], [1, '+', W.todayGlass]].forEach(function (x) {
        var b = line('button', '', x[1]);
        b.type = 'button'; b.setAttribute('aria-label', x[2]); b.disabled = t.water.n + x[0] < 0;
        b.onclick = function () { b.disabled = true; askNotes({ glasses: t.water.n + x[0] }); };
        todayBox.appendChild(b);
      });
    }
    if (t.gauges.length) todayBox.appendChild(line('h3', '', W.todayNumbers));
    t.gauges.forEach(function (g) {
      var form = document.createElement('form'), boxes = g.two ? ['v', 'w'] : ['v'];
      if (g.two) form.className = 'pair'; // two boxes and a long name do not fit side by side on a phone (D44)
      form.appendChild(line('span', '', g.name + ' '));
      boxes = boxes.map(function (k) { var i = document.createElement('input'); i.type = 'number'; i.step = 'any'; i.required = true; i.inputMode = 'decimal'; i.setAttribute('aria-label', g.name + ' ' + g.unit); if (g[k] !== undefined) i.value = g[k]; form.appendChild(i); return i; });
      form.appendChild(line('small', '', ' ' + g.unit + ' ')); form.appendChild(line('button', '', W.todayKeep));
      form.onsubmit = function (e) { e.preventDefault(); var m = { gauge: g.id, part: g.part, v: boxes[0].valueAsNumber }; if (g.two) m.w = boxes[1].valueAsNumber; askNotes(m); };
      todayBox.appendChild(form);
    });
  }
  function askNotes(msg) {
    return post('/notes', msg).then(function (r) {
      notesAsk.textContent = '';
      if (r.belongs) [[r.belongs, 'there'], [W.asNote, 'note']].forEach(function (x) {
        var b = line('button', '', x[0]); b.type = 'button';
        b.onclick = function () { notesAsk.textContent = ''; notesText.value = ''; askNotes({ text: msg.text, where: x[1] }); };
        notesAsk.appendChild(b);
      });
      if (r.answer) {
        notesAsk.appendChild(line('span', '', r.answer + ' '));
        var keep = line('button', '', W.asNote); keep.type = 'button';
        keep.onclick = function () { notesAsk.textContent = ''; notesText.value = ''; askNotes({ text: msg.text, where: 'note' }); };
        notesAsk.appendChild(keep);
      }
      if (r.told) notesAsk.appendChild(line('span', '', r.told));
      todayBox.textContent = '';
      showPills(r.today.pills);
      showPickups(r.today.pickups || []);
      todayPart(W.todayPlan, r.today.plan, function (x) { return x.at + '\u2013' + x.to + ' ' + x.text; }, function (x) { return { plan: x.n }; });
      todayPart(W.todayHabits, r.today.habits, function (x) { return x.name; }, function (x) { return { habit: x.id }; });
      (r.today.school || []).forEach(function (g) { todayPart(g.title, g.list, function (x) { return x.name; }, function (x) { return { school: x.id }; }); });
      todayMore(r.today);
      todayPart(W.todayBuy, r.today.buy, function (x) { return x.text; }, function (x) { return { buy: x.id }; });
      notesList.textContent = '';
      document.getElementById('notes-form').hidden = !r.notes;
      if (!r.notes) { if (!todayBox.firstChild) todayBox.appendChild(line('p', '', W.notesNone)); return; }
      if (!r.notes.length) notesList.appendChild(line('li', '', W.notesNone));
      r.notes.forEach(function (n) {
        var li = document.createElement('li'), words = line('span', '', n.text + ' '), b = line('button', '', W.noteTick);
        if (n.due) words.appendChild(line('small', '', n.due + (n.at ? ' ' + n.at : '')));
        b.type = 'button'; b.setAttribute('aria-label', W.noteTick + ': ' + n.text);
        b.onclick = function () { b.disabled = true; askNotes({ id: n.id }); };
        li.appendChild(words); li.appendChild(b); notesList.appendChild(li);
      });
    }, function (status) {
      if (status === 403) { notesList.textContent = W.refused; return; }
      // Whether it got there is not known: said so, and drawn again as soon as there is a way through.
      off = true; notesAsk.textContent = W.lost;
      todayBox.querySelectorAll('button,input').forEach(function (x) { x.disabled = false; });
    });
  }
  notesOpen.onclick = function () {
    var open = notesOpen.getAttribute('aria-expanded') !== 'true';
    notesOpen.setAttribute('aria-expanded', String(open));
    notesBody.hidden = !open;
    if (open) askNotes({});
  };
  // Picked up again, the phone has what came in meanwhile; what is half typed is left alone.
  document.addEventListener('visibilitychange', function () { if (idle()) askNotes({}); });
  document.getElementById('notes-form').onsubmit = function (e) {
    e.preventDefault();
    if (!notesText.value.trim()) return;
    askNotes({ text: notesText.value }).then(function () { if (!notesAsk.firstChild) notesText.value = ''; });
  };

  // What has been made, for a device the owner lets look (K229): fetched when asked for, a picture at a time.
  var works = document.getElementById('works'), worksOpen = document.getElementById('works-open'), shelf = document.getElementById('works-body');
  function showWorks() {
    shelf.textContent = W.looking;
    post('/works', {}).then(function (r) {
      shelf.textContent = r.works.length ? '' : W.worksNone;
      var ul = document.createElement('ul');
      r.works.forEach(function (w) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button';
        b.appendChild(document.createTextNode(w.title + ' '));
        b.appendChild(line('small', '', w.date));
        b.onclick = function () { look(w); };
        li.appendChild(b); ul.appendChild(li);
      });
      shelf.appendChild(ul);
    }, function () { shelf.textContent = W.refused; });
  }
  // Something to change in it (K277), from a device that may hand work in.
  var mayChange = false;
  function changeForm(w) {
    var f = document.createElement('form'), box = document.createElement('textarea'), go = line('button', '', W.changeGo), told = line('p', '', '');
    box.rows = 3; box.maxLength = 2000; box.placeholder = W.changeHint; box.setAttribute('aria-label', W.change); box.className = 'change-box';
    go.type = 'submit'; told.setAttribute('role', 'status');
    f.appendChild(line('p', '', W.change)); f.appendChild(box); f.appendChild(go); f.appendChild(told);
    f.onsubmit = function (e) {
      e.preventDefault();
      if (!box.value.trim()) return box.focus();
      go.disabled = true;
      post('/change', { id: w.id, text: box.value, nobody: calm === box.value }).then(function (r) {
        go.disabled = false;
        if (r.why === 'urgent') return urgent(told, r, function () { calm = box.value; go.click(); });
        told.textContent = r.ok ? (r.next ? W.changeNext : W.changeSent) : r.why === 'cap' ? W.cap : W.keepGone;
        if (r.ok) box.value = '';
      }, function () { go.disabled = false; told.textContent = W.refused; });
    };
    return f;
  }
  // Kept as a file (D43), from a device that may: made on the computer, sealed on its way, and put with the downloads.
  var MIME = { pdf: 'application/pdf', html: 'text/html', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', zip: 'application/zip', txt: 'text/plain', md: 'text/plain', csv: 'text/csv', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
  function keepForm(w, forms) {
    var box = document.createElement('div'), told = line('p', '', '');
    box.className = 'keep-box'; told.setAttribute('role', 'status');
    if (!forms) { box.appendChild(line('small', '', W.keepOff)); return box; }
    if (!forms.length) return box;
    box.appendChild(line('p', '', W.keep));
    if (inChat) box.appendChild(line('small', '', W.keepChat)).className = 'keep-chat';
    // How it was kept the last time comes first (D48).
    var last = localStorage.getItem('nook-keep');
    if (forms.indexOf(last) > 0) forms = [last].concat(forms.filter(function (f) { return f !== last; }));
    var all = forms.map(function (as) {
      var b = line('button', '', W.keepKinds[as] || as);
      b.type = 'button';
      b.onclick = function () {
        all.forEach(function (x) { x.disabled = true; });
        told.textContent = W.keepMaking;
        post('/take', { id: w.id, as: as }).then(function (r) {
          all.forEach(function (x) { x.disabled = false; });
          if (!r.ok) return void (told.textContent = r.why === 'size' ? W.keepSize : W.keepGone);
          var raw = atob(r.data), bytes = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([bytes], { type: MIME[r.name.split('.').pop().toLowerCase()] || 'application/octet-stream' }));
          a.download = r.name;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
          localStorage.setItem('nook-keep', as);
          told.textContent = W.keepDone.replace('{name}', function () { return r.name; }).replace('{size}', bytes.length < 1e6 ? Math.max(1, Math.round(bytes.length / 1000)) + ' KB' : (bytes.length / 1e6).toFixed(1) + ' MB');
        }, function () { all.forEach(function (x) { x.disabled = false; }); told.textContent = W.refused; });
      };
      box.appendChild(b);
      return b;
    });
    box.appendChild(told);
    return box;
  }
  function look(w) {
    shelf.textContent = W.looking;
    post('/look', { id: w.id }).then(function (r) {
      shelf.textContent = '';
      var back = line('button', '', W.back);
      back.type = 'button';
      back.onclick = showWorks;
      shelf.appendChild(line('p', '', w.title));
      shelf.appendChild(back);
      shelf.appendChild(keepForm(w, r.forms));
      if (mayChange) shelf.appendChild(changeForm(w));
      if (!r.picture) return shelf.appendChild(line('p', '', W.noPicture));
      var img = document.createElement('img');
      img.src = r.picture; img.alt = w.title;
      shelf.appendChild(img);
    }, function () { shelf.textContent = W.refused; });
  }
  worksOpen.onclick = function () {
    var open = worksOpen.getAttribute('aria-expanded') !== 'true';
    worksOpen.setAttribute('aria-expanded', String(open));
    if (open) showWorks(); else shelf.textContent = '';
  };

  var after = 0, version = -1, sight = '', can = {}, off = false;
  // A page for the family is left lying open: it keeps up by itself, past midnight as well.
  function idle() { return !document.hidden && !notesBody.hidden && !(notesBody.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox') && !document.querySelector('[data-sure]'); }
  function homeDay() { document.getElementById('home-day').textContent = new Date().toLocaleDateString([], { month: 'long', day: 'numeric', weekday: 'long' }); }
  setInterval(function () { if (!can.home) return; homeDay(); if (idle() && !off) askNotes({}); }, 30000);
  function poll() {
    if (sending) return void setTimeout(poll, 300);
    post('/poll', { after: after, asks: version }).then(function (got) {
      state.textContent = W.connected; state.className = '';
      can = got;
      document.body.classList.toggle('home', got.home);
      if (got.view) showView(got.view);
      var changed = got.role !== role;
      role = got.role;
      document.body.dataset.role = role;
      form.hidden = role !== 'commission';
      showRunning(got.running || []);
      if (got.sees === 'none') { shelf.textContent = ''; worksOpen.setAttribute('aria-expanded', 'false'); }
      works.hidden = got.sees === 'none';
      files.hidden = role !== 'commission';
      notes.hidden = !got.notes && !got.school && !got.bookings && !got.pills;
      notesOpen.textContent = got.notes ? W.notes : [got.pills && W.pills, got.school && W.school, got.bookings && W.pickups].filter(Boolean).join(' \\u00B7 ');
      // What may be seen has changed: drawn anew, so that nothing taken back is left standing.
      var may = got.notes + '|' + got.school + '|' + got.bookings + '|' + got.pills + '|' + got.home;
      if (sight !== may) { sight = may; notesBody.hidden = true; notesList.textContent = ''; todayBox.textContent = ''; notesOpen.setAttribute('aria-expanded', 'false'); if (got.home) { homeDay(); notesBody.hidden = false; if (notes.hidden) state.textContent = W.homeEmpty; else askNotes({}); } }
      else if (off && !notesBody.hidden && !notes.hidden) askNotes({});
      if (got.home && notes.hidden) state.textContent = W.homeEmpty;
      off = false;
      mayChange = got.changes === true;
      if (got.version !== version || changed) showAsks(got.asks);
      after = got.next;
      version = got.version;
      poll();
    }, function (status) {
      if (status === 403) { state.textContent = W.refused; asking.hidden = true; return; }
      off = true; state.textContent = W.offline; state.className = 'off';
      setTimeout(poll, 3000);
    });
  }
  if (me.paired) return poll();
  state.textContent = W.pairing;
  // The QR code's key works once: from here on this device uses the key of its own the shop hands back (E7).
  post('/pair', {}).then(function (r) {
    me.key = r.key; key = unb64(r.key); me.paired = true; localStorage.setItem('nook', JSON.stringify(me));
    state.textContent = W.connected; poll();
  }, function () { state.textContent = W.refused; });
})();
</script></body></html>`;
}
