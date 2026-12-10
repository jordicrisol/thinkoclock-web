// Construeix INFERA: el panell central (infera/) i l'informe interactiu de cada municipi (infera/<slug>/).
// Cada pàgina surt xifrada (AES-256-GCM, clau PBKDF2-SHA256 de 600.000 iteracions) amb la seva contrasenya:
//   PW_INFERA (panell central) i PW_<MUNICIPI> (la mateixa del simulador del client).
// Les dades privades (privat/) no són al repositori: per això les pàgines es construeixen en local.
// Ús:  PW_INFERA=... PW_VILADECANS=... node scripts/build.mjs [panell] [viladecans] ...
//      DEV=1 node scripts/build.mjs   → còpies sense xifrar a dist/ (només per revisar)
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as c } from 'node:crypto'; import * as esbuild from 'esbuild';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..'), web = path.join(root, '..');
const DEV = !!process.env.DEV; const want = process.argv.slice(2);
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=Source+Sans+3:wght@400;600;700;800&family=Space+Grotesk:wght@300;600;700&display=swap" rel="stylesheet">`;

async function bundle(code) {
  const r = await esbuild.build({ stdin: { contents: code, resolveDir: path.join(root, 'src'), loader: 'js' }, bundle: true, minify: !process.env.NOMIN, format: 'iife', write: false, target: 'es2020', loader: { '.json': 'json', '.ts': 'ts', '.svg': 'base64' } });
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
}
const app = (title, css, js) => `<!DOCTYPE html><html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title}</title>${FONTS}<style>${css}</style></head><body><script>${js}</script></body></html>`;

async function lock(html, pw, { title, h1, sub, key, accent = '#c9a84c' }) {
  const enc = new TextEncoder(), salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), IT = 600000;
  const base = await c.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  const k = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: IT, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(html)));
  const b64 = (u) => Buffer.from(u).toString('base64');
  return `<!DOCTYPE html>
<html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="infera" content="xifrat">
<title>${title} · Accés</title>${FONTS}
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111213;color:#f0eee9;font:17px/1.5 'Source Sans 3',Arial,sans-serif;padding:20px}
.box{width:min(420px,100%);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:28px}
.logo{font-family:'Space Grotesk',Arial,sans-serif;display:inline-flex;align-items:center;gap:.2em;font-size:22px;margin-bottom:22px}.logo b{font-weight:700}.logo i{display:block;width:1.5px;height:1.3em;background:rgba(255,255,255,.4)}.logo span{font-weight:300;color:rgba(255,255,255,.75)}
h1{font-family:'Playfair Display',Georgia,serif;font-size:32px;line-height:1.05;margin:0 0 8px}p{margin:0 0 18px;color:rgba(255,255,255,.72);font-size:15px}
label{display:block;font-size:14px;color:rgba(255,255,255,.75);margin-bottom:6px}
input{width:100%;font:17px 'Source Sans 3',Arial,sans-serif;padding:12px;min-height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.2);color:#fff}
input:focus-visible,button:focus-visible{outline:3px solid ${accent};outline-offset:1px}
button{margin-top:12px;width:100%;min-height:48px;border:0;border-radius:10px;background:#f0eee9;color:#111213;font:700 16px 'Source Sans 3',Arial,sans-serif;cursor:pointer}
.err{color:#ffb3b3;font-size:14px;min-height:20px;margin-top:10px}.rem{display:flex;gap:8px;align-items:center;margin:12px 0 0;cursor:pointer}.rem input{width:auto;min-height:0;margin:0;accent-color:${accent}}
.bar{height:4px;background:${accent};border-radius:4px;width:48px;margin-bottom:14px}</style></head><body>
<form class="box" id="f" autocomplete="off"><div class="logo"><b>THINK</b><i></i><span>O'CLOCK</span></div><div class="bar"></div>
<h1>${h1}</h1><p>${sub}</p>
<label for="pw">Contrasenya</label><input id="pw" type="password" autocomplete="current-password" required autofocus>
<label class="rem"><input type="checkbox" id="rem"> Recorda'm en aquest dispositiu</label>
<button type="submit" id="go">Entrar</button><div class="err" id="err" role="alert"></div></form>
<script>{const D={salt:"${b64(salt)}",iv:"${b64(iv)}",it:${IT},ct:"${b64(ct)}"};const u=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));const K=${JSON.stringify(key)};
async function open(pw,keep){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:u(D.salt),iterations:D.it,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
const html=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(D.iv)},key,u(D.ct)));
try{sessionStorage.setItem(K,pw);if(keep)localStorage.setItem(K,pw)}catch(e){}
document.open();document.write(html);document.close();setTimeout(function(){try{var b=document.createElement('button');b.type='button';b.textContent='Sortir';b.setAttribute('style','position:fixed;right:12px;bottom:12px;z-index:2147483000;font:600 13px system-ui,sans-serif;padding:6px 12px;border-radius:8px;border:1px solid rgba(127,127,127,.5);background:rgba(20,20,20,.85);color:#fff;cursor:pointer');b.onclick=function(){try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}location.reload()};document.body.appendChild(b)}catch(e){}},0)}
const f=document.getElementById('f'),err=document.getElementById('err'),go=document.getElementById('go');
f.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';go.disabled=true;go.textContent='Obrint…';try{await open(document.getElementById('pw').value,document.getElementById('rem').checked)}catch(x){err.textContent='Contrasenya incorrecta.';go.disabled=false;go.textContent='Entrar'}});
let s=null;try{s=sessionStorage.getItem(K)||localStorage.getItem(K)}catch(e){}if(s)open(s).catch(()=>{try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}});}</script></body></html>`;
}

async function out(rel, html, pwVar, meta) {
  if (DEV) { const p = path.join(root, 'dist', rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); console.log('DEV', p, Math.round(html.length / 1024), 'KB'); return; }
  const pw = process.env[pwVar]; if (!pw) { console.error(`Falta ${pwVar}: ${rel} no es publica`); process.exitCode = 2; return; }
  if (pw.length < 12) { console.error(`${pwVar} massa curta (mínim 12)`); process.exitCode = 2; return; }
  const p = path.join(web, 'infera', rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, await lock(html, pw, meta));
  console.log('xifrat', p);
}

const css = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
if (!want.length || want.includes('panell')) {
  const fitxes = fs.readdirSync(path.join(root, 'privat')).filter((d) => fs.existsSync(path.join(root, 'privat', d, 'model.json')));
  const js = await bundle(`import {render} from './manager.js'; import D from './data.json'; import B from './informes/bases.json'; ${fitxes.map((s, i) => `import F${i} from '../privat/${s}/model.json';`).join(' ')} render(D, {${fitxes.map((s, i) => `${JSON.stringify(s)}: F${i}`).join(',')}}, B);`);
  await out('index.html', app("INFERA · Think O'Clock", css('style.css'), js), 'PW_INFERA', { title: 'INFERA', h1: 'INFERA', sub: "Panell central d'intel·ligència electoral", key: 'infera-pw' });
}
for (const slug of fs.readdirSync(path.join(root, 'privat')).filter((d) => fs.existsSync(path.join(root, 'privat', d, 'informe.json')))) {
  if (want.length && !want.includes(slug)) continue;
  const I = JSON.parse(fs.readFileSync(path.join(root, 'privat', slug, 'informe.json'), 'utf8'));
  const rep = I.plantilla ? `report-${I.plantilla}.js` : fs.existsSync(path.join(root, 'src', `report-${slug}.js`)) ? `report-${slug}.js` : 'report.js';
  const js = await bundle(`import {render} from './${rep}'; import F from '../privat/${slug}/model.json'; import B from './informes/bases.json'; import I from '../privat/${slug}/informe.json'; import D from './informes/${slug}-dades.json'; render(I, D, F, B[F.mun]);`);
  const pdfj = path.join(root, 'src/informes', `${slug}-pdf.json`); // presentació definitiva per al PDF, xifrada a part (es baixa en demanar-la)
  if (fs.existsSync(pdfj)) { const txt = fs.readFileSync(pdfj, 'utf8');
    if (DEV) { fs.mkdirSync(path.join(root, 'dist', slug), { recursive: true }); fs.writeFileSync(path.join(root, 'dist', slug, 'pdf.json'), txt); }
    else if (process.env['PW_' + slug.toUpperCase()]) { const pw = process.env['PW_' + slug.toUpperCase()], salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), it = 600000;
      const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const k = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(txt)); const b64 = (u) => Buffer.from(u).toString('base64');
      fs.writeFileSync(path.join(web, 'infera', slug, 'pdf.enc'), JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), it, ct: b64(ct) })); console.log('xifrat', slug + '/pdf.enc'); } }
  await out(`${slug}/index.html`, app(`${I.titol} · ${I.client}`, css(fs.existsSync(path.join(root, 'src', `report-${slug}.css`)) ? `report-${slug}.css` : 'report.css'), js), 'PW_' + slug.toUpperCase(),
    { title: I.titol, h1: I.titol, sub: `${I.client} · Informe interactiu · Accés restringit`, key: `infera-${slug}-pw`, accent: I.color });
}
