// Construeix el panell global i l'escriu xifrat a ../../simulador29n/index.html.
// Contrasenya: variable PANELL_29N_PW (a GitHub, secret del repositori). No es desa enlloc.
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as c } from 'node:crypto'; import * as esbuild from 'esbuild';
const here = path.dirname(new URL(import.meta.url).pathname);
const pw = process.env.PANELL_29N_PW; if (!pw) { console.error('ERROR: falta el secret PANELL_29N_PW'); process.exit(2); }
const out = process.env.OUT || path.join(here, '../../simulador29n/index.html');
const r = await esbuild.build({ entryPoints: [path.join(here, 'src/main.ts')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', external: ['html2canvas', 'dompurify', 'canvg'],
  define: { __API__: JSON.stringify(process.env.PANELL_API || '') }, loader: { '.json': 'json' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(here, 'src/style.css'), 'utf8');
const app = `<!DOCTYPE html><html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Seguiment 29N · Think O'Clock</title><style>${css}</style></head><body><script>${js}</script></body></html>`;
const enc = new TextEncoder(), salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), IT = 600000;
const base = await c.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: IT, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(app)));
const b64 = (u) => Buffer.from(u).toString('base64');
const page = `<!DOCTYPE html>
<html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="panell29n" content="xifrat">
<title>SEGUIMENT 29N · Accés</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Source+Sans+3:wght@400;600;700&family=Space+Grotesk:wght@300;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111213;color:#f0eee9;font:17px/1.5 'Source Sans 3',Arial,sans-serif;padding:20px}
.box{width:min(420px,100%);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:28px}
.logo{font-family:'Space Grotesk',Arial,sans-serif;display:inline-flex;align-items:center;gap:.2em;font-size:22px;margin-bottom:22px}.logo b{font-weight:700}.logo i{display:block;width:1.5px;height:1.3em;background:rgba(255,255,255,.4)}.logo span{font-weight:300;color:rgba(255,255,255,.75)}
h1{font-family:'Playfair Display',Georgia,serif;font-size:32px;line-height:1.05;margin:0 0 8px}p{margin:0 0 18px;color:rgba(255,255,255,.72);font-size:15px}
label{display:block;font-size:14px;color:rgba(255,255,255,.75);margin-bottom:6px}
input{width:100%;font:17px 'Source Sans 3',Arial,sans-serif;padding:12px;min-height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.2);color:#fff}
input:focus-visible,button:focus-visible{outline:3px solid #c9a84c;outline-offset:1px}
button{margin-top:12px;width:100%;min-height:48px;border:0;border-radius:10px;background:#f0eee9;color:#111213;font:700 16px 'Source Sans 3',Arial,sans-serif;cursor:pointer}
.err{color:#ffb3b3;font-size:14px;min-height:20px;margin-top:10px}
</style></head><body>
<form class="box" id="f" autocomplete="off">
<div class="logo"><b>THINK</b><i></i><span>O'CLOCK</span></div>
<h1>SEGUIMENT 29N</h1><p>Panell global · Badalona, Roses, Manresa, Viladecans i Granollers</p>
<label for="pw">Contrasenya</label><input id="pw" type="password" autocomplete="current-password" required autofocus>
<button type="submit" id="go">Entrar</button><div class="err" id="err" role="alert"></div>
</form>
<script>
{
const D={salt:"${b64(salt)}",iv:"${b64(iv)}",it:${IT},ct:"${b64(ct)}"};
const u=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
async function open(pw){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:u(D.salt),iterations:D.it,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const html=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(D.iv)},key,u(D.ct)));
  try{sessionStorage.setItem('p29n-pw',pw)}catch(e){}
  document.open();document.write(html);document.close();
}
const f=document.getElementById('f'),err=document.getElementById('err'),go=document.getElementById('go');
f.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';go.disabled=true;go.textContent='Obrint…';
  try{await open(document.getElementById('pw').value)}catch(x){err.textContent='Contrasenya incorrecta.';go.disabled=false;go.textContent='Entrar'}});
let s=null;try{s=sessionStorage.getItem('p29n-pw')}catch(e){}
if(s)open(s).catch(()=>{try{sessionStorage.removeItem('p29n-pw')}catch(e){}});
}
</script></body></html>`;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, page);
console.log('panell xifrat:', out, Math.round(page.length / 1024), 'KB');
