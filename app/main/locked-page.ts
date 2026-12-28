import { createCipheriv, pbkdf2, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { MANY, TURNS } from './one-file';

/** Rounds of the key made from the password: slow for someone guessing, about a second on a phone. */
const ROUNDS = 600_000;
export type LockedWords = { lang: string; title: string; ask: string; open: string; opening: string; wrong: string; cannot: string };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A page that opens only with its password (plan-2.1.md K239): the whole work encrypted with AES-256-GCM inside a small page that
 * asks for it and opens it on the reader's own device. Nothing of the work, its title included, can be read without it.
 */
export async function lockedPage(html: Buffer, password: string, words: LockedWords): Promise<Buffer> {
  const [salt, iv] = [randomBytes(16), randomBytes(12)];
  const cipher = createCipheriv('aes-256-gcm', await promisify(pbkdf2)(password.normalize('NFC'), salt, ROUNDS, 32, 'sha256'), iv);
  const body = Buffer.concat([cipher.update(html), cipher.final(), cipher.getAuthTag()]);
  const said = JSON.stringify({ opening: words.opening, wrong: words.wrong, cannot: words.cannot }).replaceAll('<', '\\u003c');
  return Buffer.from(`<!DOCTYPE html>
<html lang="${escape(words.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escape(words.title)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4efe3;color:#2f261d;font:17px/1.6 system-ui,sans-serif}form{width:min(320px,84vw);display:grid;gap:12px}label{font-size:19px}input,button{font:inherit;padding:10px 12px;border:1px solid #8a6a4a;border-radius:6px;box-sizing:border-box;width:100%}input{background:#fffdf7;color:inherit}button{background:#6b4a2f;color:#fff}p{margin:0;min-height:1.6em}</style></head>
<body><form><label for="p">${escape(words.ask)}</label><input id="p" type="password" autocomplete="off" autofocus><button>${escape(words.open)}</button><p role="status"></p></form>
<script type="application/octet-stream" id="d">${body.toString('base64')}</script>
<script>(function(){var W=${said},f=document.querySelector('form'),p=document.getElementById('p'),s=document.querySelector('p'),b=function(x){return Uint8Array.from(atob(x),function(c){return c.charCodeAt(0)})};
if(!window.crypto||!crypto.subtle){s.textContent=W.cannot;return}
f.onsubmit=function(e){e.preventDefault();if(!p.value)return;s.textContent=W.opening;
crypto.subtle.importKey('raw',new TextEncoder().encode(p.value.normalize('NFC')),'PBKDF2',false,['deriveKey']).then(function(k){return crypto.subtle.deriveKey({name:'PBKDF2',salt:b('${salt.toString('base64')}'),iterations:${ROUNDS},hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt'])}).then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:b('${iv.toString('base64')}')},k,b(document.getElementById('d').textContent))}).then(function(d){var h=new TextDecoder().decode(d);if(h.indexOf('${MANY.replace('"', '\\"')}')<0){document.open();document.write(h);document.close();return}
// Several pages: read again for another one, this page would ask for the password each time.
${TURNS}var i=document.createElement('iframe');i.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff';i.srcdoc=h;document.body.replaceChildren(i)},function(){s.textContent=W.wrong;p.select()})}})()</script></body></html>
`);
}
