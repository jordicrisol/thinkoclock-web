// Xifra dist/index.html amb AES-256-GCM (clau PBKDF2-SHA256, 600.000 iteracions) i l'escriu a ../granollers2027/index.html.
// La contrasenya NO es desa enlloc: PW=... npm run publish:page
// Xifra la pàgina amb AES-256-GCM; clau derivada amb PBKDF2-SHA256. Ús: PW=... node build_locked.js in.html out.html
import fs from 'node:fs'; import { webcrypto as c } from 'node:crypto';
(async()=>{
  const inp='dist/index.html',out='../granollers2027/index.html',pw=process.env.PW;if(!pw)throw Error('Cal la variable PW amb la contrasenya: PW=... npm run publish:page');fs.mkdirSync('../granollers2027',{recursive:true});
  const html=fs.readFileSync(inp,'utf8'),enc=new TextEncoder();
  const salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12)),IT=600000;
  const base=await c.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
  const key=await c.subtle.deriveKey({name:'PBKDF2',salt,iterations:IT,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
  const ct=new Uint8Array(await c.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(html)));
  const b64=u=>Buffer.from(u).toString('base64');
  const page=`<!DOCTYPE html>
<html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>GRANOLLERS 2027 · Accés</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&family=Source+Sans+3:wght@400;600&family=Space+Grotesk:wght@300;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111213;color:#f0eee9;font:17px/1.5 'Source Sans 3',Arial,sans-serif;padding:20px}
.box{width:min(420px,100%);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:28px}
.logo{font-family:'Space Grotesk',Arial,sans-serif;display:inline-flex;align-items:center;gap:.2em;letter-spacing:-.03em;font-size:22px;margin-bottom:22px}.logo b{font-weight:700}.logo i{display:block;width:1.5px;height:1.3em;background:rgba(255,255,255,.4)}.logo span{font-weight:300;color:rgba(255,255,255,.75)}
h1{font-family:'Playfair Display',Georgia,serif;font-size:32px;line-height:1.05;margin:0 0 8px}
p{margin:0 0 18px;color:rgba(255,255,255,.72);font-size:15px}
label{display:block;font-size:14px;color:rgba(255,255,255,.75);margin-bottom:6px}
input{width:100%;font:17px 'Source Sans 3',Arial,sans-serif;padding:12px;min-height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.2);color:#fff}
input:focus-visible,button:focus-visible{outline:3px solid #c9a84c;outline-offset:1px}
button{margin-top:12px;width:100%;min-height:48px;border:0;border-radius:10px;background:#f0eee9;color:#111213;font:700 16px 'Source Sans 3',Arial,sans-serif;cursor:pointer}
.err{color:#ffb3b3;font-size:14px;min-height:20px;margin-top:10px}
.rem{display:flex;gap:8px;align-items:center;margin:12px 0 0;cursor:pointer}.rem input{width:auto;min-height:0;margin:0;accent-color:#c9a84c}
</style></head><body>
<form class="box" id="f" autocomplete="off">
<div class="logo"><b>THINK</b><i></i><span>O'CLOCK</span></div>
<h1>GRANOLLERS 2027</h1><p style="margin-top:-4px">Electoral Intelligence · A Think O'Clock product</p>
<p>Accés restringit. Introdueix la contrasenya.</p>
<label for="pw">Contrasenya</label><input id="pw" type="password" autocomplete="current-password" required autofocus>
<label class="rem"><input type="checkbox" id="rem"> Recorda'm en aquest dispositiu</label>
<button type="submit" id="go">Entrar</button><div class="err" id="err" role="alert"></div>
</form>
<script>
{
const D={salt:"${b64(salt)}",iv:"${b64(iv)}",it:${IT},ct:"${b64(ct)}"};
const u=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
const K='g2027-pw';
async function open(pw,keep){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:u(D.salt),iterations:D.it,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const html=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(D.iv)},key,u(D.ct)));
  try{sessionStorage.setItem(K,pw);if(keep)localStorage.setItem(K,pw)}catch(e){}
  /*pont29n*/document.open();document.write(html.replace(/<head[^>]*>/i,function(h){return h+'<script src="/dades29n/pont.js?v=4" data-mun="granollers" data-key="granollers2027.v1"><\\/script>'}));document.close();setTimeout(function(){try{var b=document.createElement('button');b.id='toc-sortir';b.type='button';b.textContent='Sortir';b.title='Tanca la sessió i oblida la contrasenya en aquest dispositiu';b.setAttribute('style','position:fixed;right:12px;bottom:12px;z-index:2147483000;font:600 13px system-ui,sans-serif;padding:6px 12px;border-radius:8px;border:1px solid rgba(127,127,127,.5);background:rgba(20,20,20,.85);color:#fff;cursor:pointer');b.onclick=function(){try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}location.reload()};var st=document.createElement('style');st.textContent='@media print{#toc-sortir{display:none!important}}';document.body.appendChild(st);document.body.appendChild(b)}catch(e){}},0);
}
const f=document.getElementById('f'),err=document.getElementById('err'),go=document.getElementById('go');
f.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';go.disabled=true;go.textContent='Obrint…';
  try{await open(document.getElementById('pw').value,document.getElementById('rem').checked)}catch(x){err.textContent='Contrasenya incorrecta.';go.disabled=false;go.textContent='Entrar'}});
let s=null;try{s=sessionStorage.getItem(K)||localStorage.getItem(K)}catch(e){}
if(s)open(s).catch(()=>{try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}});
}
</script></body></html>`;
  fs.writeFileSync(out,page);console.log('ok',page.length);
})();
