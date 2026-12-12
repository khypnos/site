// Browser integration tests: mock Auth, Edge and PDF.js; no live student data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const bin = process.env.KHYPNOS_CHROMIUM;
const auth = `export const requireAuth=async()=>({access_token:'fixture',user:{email:'eleve@example.test'}});
export const supabase={supabaseKey:'fixture',auth:{getSession:async()=>({data:{session:await requireAuth()}})}};`;
const pdfjs = `export const GlobalWorkerOptions={};
export function getDocument(){
 let destroyed=false;const doc={numPages:5,async getPage(n){return {getViewport:({scale})=>({width:400*scale,height:600*scale}),
 render:()=>({promise:new Promise(resolve=>setTimeout(resolve,15))}),cleanup(){}}}};
 return {promise:Promise.resolve(doc),destroy:async()=>{destroyed=true;window.__destroyCount=(window.__destroyCount||0)+1}};
}`;
const feedback = `export function loadingFeedback(target){target.setAttribute('aria-busy','true');target.innerHTML='<div class="ux-loading">Chargement</div>';return ()=>target.setAttribute('aria-busy','false')}`;
const realCss = await fs.readFile(new URL('../css/annales-corrigees.css', import.meta.url), 'utf8');
const css = `.pdf-modal,.annale-modal{display:none}.pdf-modal.active,.annale-modal.active{display:block}
.pdf-canvas-wrap{height:400px;width:450px;overflow:auto}.pdf-canvas-container{position:relative}
.pdf-canvas-container canvas{display:block}.pdf-watermark{position:absolute;top:0}`;
const result = (route, method) => {
 if (route === 'get-annales-v2') return {mode:'etudiant',student:{email:'eleve@example.test'},annales:[{annee_session:2024,notion_page_id:'year-2024',titre:'Annales 2024',statut:'disponible'}]};
 if (route === 'get-annale-content-v2') return {mode:'etudiant',titre:'Annales 2024',statut:'disponible',has_pdf_fondamentale:true,content:[{type:'pdf',url:'https://fixture.test/test.pdf',caption:[{text:'Épreuve fondamentale'}]}]};
 if (route === 'quiz-annales-ve' && method === 'POST') return {};
 return null;
};

test('Les deux parcours utilisent le même visualiseur PDF', {skip:!bin && 'Set KHYPNOS_CHROMIUM'}, async t => {
 const server = http.createServer(async (req,res) => {
  const pathname = new URL(req.url,'http://fixture').pathname;
  if (pathname === '/espace-client/auth.js') {res.setHeader('Content-Type','text/javascript');return res.end(auth)}
  if (pathname === '/espace-client/qcm-access.js') {res.setHeader('Content-Type','text/javascript');return res.end('export const escapeHTML=s=>String(s??"");')}
  if (pathname === '/js/ui-feedback-v2.js') {res.setHeader('Content-Type','text/javascript');return res.end(feedback)}
  if (pathname === '/js/annales-publication-v2.js') {res.setHeader('Content-Type','text/javascript');return res.end('export const recentPublication=()=>false')}
  if (pathname.endsWith('.css')) {res.setHeader('Content-Type','text/css');return res.end(pathname==='/css/annales-corrigees.css'?realCss+'\n'+css:css)}
  try {const content=await fs.readFile(new URL('.'+pathname,root));res.setHeader('Content-Type',pathname.endsWith('.html')?'text/html':'text/javascript');return res.end(content)}
  catch {res.setHeader('Content-Type','text/javascript');return res.end('window.FooterManager=class{init(){}}')}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:bin,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/**',r=>r.fulfill({status:200,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:pdfjs}));
 await page.route('https://fbxiynomlxrjasbbcipp.supabase.co/**',async route=>{
  const req=route.request();const u=new URL(req.url());const name=u.pathname.split('/').pop();
  let data=result(name,req.method());
  if(name==='quiz-annales-ve'&&req.method()==='GET'){
   const action=u.searchParams.get('action');
   data=action==='correction'?{correction:{pdf_page:3,pdf_y_ratio:0.5}}:{domaines:[{domaine:'cardio',seen_questions:0,total_questions:1}],selected_domaine:u.searchParams.get('domaine')||'',questions:u.searchParams.has('domaine')?[{id:'q1',annee:2024,track:'fondamentale',enonce_html:'Question test',pdf_page:2,pdf_y_ratio:0}]:[]};
  }
  await route.fulfill({status:data?200:404,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(data||{})});
 });
 const base=`http://127.0.0.1:${server.address().port}`;
 async function ready(selector){await page.locator(selector+' .pdf-canvas-container').last().waitFor();await page.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-busy')==='false',selector)}
 async function expectProtections(modal){
  assert.equal(await page.locator(modal).evaluate(el=>el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))),false);
  for (const key of ['p','s']) assert.equal(await page.evaluate(k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k,ctrlKey:true,bubbles:true,cancelable:true})),key),false);
  await page.emulateMedia({media:'print'});assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).display),'none');await page.emulateMedia({media:'screen'});
 }
 try {
  await t.test('Annales corrigées : modal, filigrane, protections et retour',async()=>{
   await page.goto(base+'/espace-client/annales-corrigees.html');
   await page.locator('.annale-card').click();await page.locator('button.pdf-card').first().click();
   await ready('#pdf-canvas-wrap');assert.equal(await page.locator('#pdf-canvas-wrap canvas').count(),5);
   assert.match(await page.locator('#pdf-canvas-wrap .pdf-watermark-text').first().textContent(),/eleve@example.test/);
   assert.equal(await page.locator('#pdf-modal-title').textContent(),'Épreuve fondamentale');
   await expectProtections('#pdf-modal');
   await page.keyboard.press('Escape');assert.equal(await page.locator('#pdf-modal').getAttribute('aria-hidden'),'true');
   assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('pdf-card')),true);
   assert.equal(await page.locator('#annale-modal').getAttribute('aria-hidden'),'false');
  });
  await t.test('Entraînement : correction prioritaire, saut puis protections',async()=>{
   await page.goto(base+'/espace-client/quiz-annales-ve.html');await page.locator('.qve-domain-card').click();
   await page.locator('#qve-open-pdf').click();await ready('#qve-pdf-canvas-wrap');
   assert.equal(await page.locator('#qve-pdf-canvas-wrap canvas').count(),5);
   assert.match(await page.locator('#qve-pdf-canvas-wrap .pdf-watermark-text').first().textContent(),/eleve@example.test/);
   const scroll=await page.locator('#qve-pdf-canvas-wrap').evaluate(w=>{
    const b=w.querySelector('[data-page-num="3"]');return {actual:w.scrollTop,expected:Math.round(b.getBoundingClientRect().top-w.getBoundingClientRect().top+w.scrollTop+b.offsetHeight*.5)};
   });
   assert(Math.abs(scroll.actual-scroll.expected)<=1,JSON.stringify(scroll));
   await expectProtections('#qve-pdf-modal');
   await page.keyboard.press('Escape');assert.equal(await page.locator('#qve-pdf-modal').getAttribute('aria-hidden'),'true');
   assert.equal(await page.evaluate(()=>document.activeElement?.id),'qve-open-pdf');
   assert.equal(await page.locator('#qve-main').evaluate(e=>e.inert),false);
  });
  await t.test('Fermer pendant le rendu annule la tâche et ne réaffiche pas le PDF',async()=>{
   await page.locator('#qve-open-pdf').click();await page.locator('#qve-pdf-modal.active').waitFor();
   await page.locator('#qve-pdf-modal-close').click();await page.waitForTimeout(200);
   assert.equal(await page.locator('#qve-pdf-canvas-wrap canvas').count(),0);
   assert((await page.evaluate(()=>window.__destroyCount||0))>0);
  });
  assert.deepEqual(errors,[]);
 } finally {await page.close();await browser.close();await new Promise(r=>server.close(r));}
});
