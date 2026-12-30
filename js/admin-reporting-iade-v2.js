import { supabase, requireAuth } from '/espace-client/auth.js?v=private-8f7f3e754a79cf36'
import { checkAdminAccess } from '/js/admin-access-v2.js?v=private-8f7f3e754a79cf36'
import { createIadePdf } from '/js/iade-report-pdf-v2.js?v=private-8f7f3e754a79cf36'

const endpoint = 'https://fbxiynomlxrjasbbcipp.supabase.co/functions/v1/admin-iade-reporting'
const el = id => document.getElementById(id)
const student = el('iade-report-student'), month = el('iade-report-month')
const one = el('iade-report-one'), all = el('iade-report-all'), status = el('iade-report-status')
let roster = [], busy = false, ready = false

function parisMonth() {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).formatToParts(new Date())
  return `${parts.find(x=>x.type==='year').value}-${parts.find(x=>x.type==='month').value}`
}
function previousMonth(value) {
  let [y,m] = value.split('-').map(Number); if (--m === 0) { m=12; y-- }
  return `${y}-${String(m).padStart(2,'0')}`
}
function message(text) { status.textContent = text }
function controls() {
  const hasMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(month.value) && month.value >= '2020-01' && month.value <= parisMonth()
  student.disabled = busy || !ready || !roster.length
  month.disabled = busy || !ready
  one.disabled = busy || !ready || !hasMonth || !roster.some(s=>s.id===student.value)
  all.disabled = busy || !ready || !hasMonth || !roster.length
  el('admin-reporting-domain').setAttribute('aria-busy', String(busy))
}
async function call(body) {
  const { data, error } = await supabase.auth.getSession()
  if (error || !data?.session) throw new Error('Session expirée. Reconnecte-toi.')
  const response = await fetch(endpoint, {
    method:'POST', headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},
    body:JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(45000),
  })
  const payload = await response.json().catch(()=>({}))
  if (!response.ok) {
    if (response.status===401) throw new Error('Session expirée. Reconnecte-toi.')
    if (response.status===403) throw new Error('Accès administrateur refusé.')
    throw new Error('Données du rapport indisponibles. Vérifie l’API et réessaie.')
  }
  return payload
}
function loadScript(url, integrity, check) {
  if (check()) return Promise.resolve()
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=url;s.integrity=integrity;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer'
    s.onload=()=>check()?resolve():reject(new Error('Bibliothèque de génération indisponible.'))
    s.onerror=()=>reject(new Error('Impossible de charger la bibliothèque de génération. Vérifie la connexion.'))
    document.head.append(s)
  })
}
const loadPdf=()=>loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js','sha384-en/ztfPSRkGfME4KIm05joYXynqzUgbsG5nMrj/xEFAHXkeZfO3yMK8QQ+mP7p1/',()=>typeof globalThis.jspdf?.jsPDF==='function')
const loadZip=()=>loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG',()=>typeof globalThis.JSZip==='function')
let logoPromise
function loadLogo() {
  if (!logoPromise) logoPromise = fetch('/img/KhypnosLogo.png', {cache:'force-cache'}).then(async response => {
    if (!response.ok) throw new Error('Logo Khypnos indisponible. Vérifie la connexion.')
    const blob = await response.blob()
    return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Lecture du logo impossible.'));reader.readAsDataURL(blob)})
  }).catch(error=>{logoPromise=null;throw error})
  return logoPromise
}
function filename(s,m) {
  const name=(s.name || s.email || 'etudiant').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,45) || 'etudiant'
  return `Khypnos-IADE-${name}-${s.id}-${m}.pdf`
}
function download(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.hidden=true
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function makeReport(s,m) {
  const result=await call({action:'report',student_id:s.id,month:m})
  if (!result.report || result.report.student?.id!==s.id || result.report.month!==`${m}-01`) throw new Error('Réponse du rapport incohérente. Aucun fichier téléchargé.')
  return createIadePdf(result.report, globalThis.jspdf.jsPDF, await loadLogo())
}
async function generateOne() {
  const s=roster.find(x=>x.id===student.value),m=month.value;if(!s||one.disabled)return
  busy=true;controls();message('Préparation du rapport PDF…')
  try { await loadPdf(); const blob=await makeReport(s,m);download(blob,filename(s,m));message('PDF préparé et téléchargement lancé. Vérifie les données et leur couverture avant diffusion.') }
  catch(e){message(e.message || 'Génération impossible. Aucun fichier téléchargé.')}
  finally{busy=false;controls()}
}
async function generateAll() {
  if(all.disabled)return
  const chosen=[...roster],m=month.value
  if(!confirm(`Générer ${chosen.length} rapport(s) confidentiel(s) pour ${m} ?\n\nUn seul ZIP sera téléchargé sur cet appareil. Aucun rapport ne sera envoyé aux étudiants.`))return
  busy=true;controls();message('Chargement des outils de génération…')
  try {
    await Promise.all([loadPdf(),loadZip()]);const zip=new globalThis.JSZip()
    for(let i=0;i<chosen.length;i++){
      message(`Génération du rapport ${i+1} sur ${chosen.length}…`)
      const pdf=await makeReport(chosen[i],m)
      zip.file(filename(chosen[i],m),await pdf.arrayBuffer())
    }
    message('Création du ZIP…')
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}})
    download(blob,`Khypnos-IADE-reporting-${m}.zip`)
    message(`${chosen.length} rapport(s) préparé(s) ; téléchargement du ZIP lancé. Vérifie les données avant diffusion.`)
  } catch(e){message((e.message||'Génération interrompue.')+' Aucun ZIP partiel téléchargé.')}
  finally{busy=false;controls()}
}
student.addEventListener('change',controls);month.addEventListener('change',controls)
one.addEventListener('click',generateOne);all.addEventListener('click',generateAll)
try {
  const session=await requireAuth()
  if(session){
    await checkAdminAccess()
    month.max=parisMonth();month.value=previousMonth(month.max)
    const data=await call({action:'students'})
    if(!Array.isArray(data.students))throw new Error('Liste des étudiants indisponible.')
    roster=data.students.filter(x=>typeof x.id==='string'&&typeof x.email==='string')
    const fragment=document.createDocumentFragment(),placeholder=document.createElement('option')
    placeholder.value='';placeholder.textContent=roster.length?'Sélectionner un étudiant':'Aucun étudiant éligible';fragment.append(placeholder)
    for(const s of roster){const option=document.createElement('option');option.value=s.id;option.textContent=s.name?`${s.name} — ${s.email}`:s.email;fragment.append(option)}
    student.replaceChildren(fragment);ready=true;controls()
    message(roster.length?`${roster.length} étudiant(s) éligible(s). Choisis un mois et un étudiant, ou génère tous les rapports.`:'Aucun profil infirmier avec abonnement actif.')
  }
} catch(e){message(e.message||'Accès au reporting indisponible.');ready=false;controls()}
