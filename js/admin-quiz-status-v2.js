// État suivi localement par génération. Aucun secret et aucune donnée étudiante ne sont stockés.
const PREFIX='khypnos.quiz-publication.v1.';
const shaOK=s=>typeof s==='string'&&/^[a-f0-9]{40}$/i.test(s);
const runOK=id=>Number.isSafeInteger(Number(id))&&Number(id)>0;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const workflow='https://github.com/khypnos/publi_khypnos/actions/workflows/admin-annales-quiz-publish-v2.yml';
export function createQuizPublicationTracker({call,actionFeedback,getCurrent,canUse}){
 const memory=new Map();let timer=null,inFlight=false;
 function read(id){if(memory.has(id))return memory.get(id);try{const x=JSON.parse(localStorage.getItem(PREFIX+id)||'null');if(x&&['dispatching','waiting','running','completed','failed','unknown'].includes(x.status)){if(x.status==='dispatching')x.status='unknown';memory.set(id,x);return x}}catch{}return null;}
 function save(id,x){memory.set(id,x);try{localStorage.setItem(PREFIX+id,JSON.stringify(x))}catch{}}
 function link(s){return runOK(s?.runId)?`https://github.com/khypnos/publi_khypnos/actions/runs/${Number(s.runId)}`:workflow;}
 function locked(id){const s=read(id);return !!s&&['dispatching','waiting','running','unknown'].includes(s.status);}
 function paint(){
  const j=getCurrent(),box=document.getElementById('quiz-publication-status'),btn=document.getElementById('publish-quiz'),github=document.getElementById('quiz-actions-link');if(!j||!box||!btn||!github)return;
  const s=read(j.id),panel=btn.parentElement.querySelector(':scope > .ux-action-feedback');
  btn.disabled=!canUse()||locked(j.id);github.href=link(s);
  if(!s){if(panel)panel.hidden=true;box.hidden=true;box.replaceChildren();return;}
  let text='',tone='idle',busy=false;
  if(s.status==='dispatching'){text='Envoi de la demande de publication du quiz dans Supabase… résultat pas encore confirmé.';tone='working';busy=true;}
  else if(s.status==='waiting'){text='Publication du quiz dans Supabase demandée · en attente dans GitHub…';tone='working';busy=true;}
  else if(s.status==='running'){text='Publication du quiz en cours dans GitHub Actions…';tone='working';busy=true;}
  else if(s.status==='completed'){text='✅ Synchronisation du quiz terminée avec succès. Vérifie la disponibilité des questions sur le site.';tone='success';}
  else if(s.status==='failed'){text='Échec du traitement GitHub. Une publication partielle est possible : vérifie le journal avant de réessayer.';tone='error';}
  else {text=shaOK(s.sha)?'Suivi non confirmé : vérifie l’avancement avant toute nouvelle publication.':'Envoi non confirmé : vérifie GitHub avant toute nouvelle publication.';tone='warning';}
  actionFeedback(btn,{key:j.id,message:text,busy,tone,start:busy?s.startedAt:null,estimateSeconds:30});
  const currentPanel=btn.parentElement.querySelector(':scope > .ux-action-feedback');
  if(currentPanel){currentPanel.hidden=false;const estimate=currentPanel.querySelector('.ux-action-meta span:last-child');if(busy&&estimate)estimate.append(' · cette durée peut varier');}
  box.hidden=false;
  box.innerHTML=`${Array.isArray(s.keys)&&s.keys.length?`<small>Épreuves : ${escape(s.keys.join(', '))}</small>`:''}${shaOK(s.sha)&&s.status!=='dispatching'?'<p><button type="button" data-quiz-check>Vérifier l’avancement</button></p>':''}${s.status==='unknown'&&!shaOK(s.sha)?'<p><button type="button" data-quiz-unlock>Déverrouiller après vérification</button></p>':''}`;
  box.querySelector('[data-quiz-check]')?.addEventListener('click',()=>void check(j.id));
  box.querySelector('[data-quiz-unlock]')?.addEventListener('click',()=>{if(!confirm('As-tu vérifié dans GitHub que la demande précédente ne s’exécute pas ? Une nouvelle publication pourrait sinon faire doublon.'))return;save(j.id,{...s,status:'failed'});paint();});
 }
 function schedule(id){clearTimeout(timer);const s=read(id);if(s&&['waiting','running'].includes(s.status)&&getCurrent()?.id===id)timer=setTimeout(()=>void check(id),8000);}
 async function check(id){
  const s=read(id);if(!s||!shaOK(s.sha))return;if(inFlight||document.hidden){schedule(id);return;}inFlight=true;
  try{const d=await call('quiz-publish-status-v2?sha='+encodeURIComponent(s.sha));
   if(!['waiting','running','completed','failed'].includes(d.status)||((d.status!=='waiting')&&!runOK(d.run_id)))throw new Error('STATUT_INVALIDE');
   const status=d.status==='waiting'&&Date.now()-s.startedAt>300000?'unknown':d.status;
   save(id,{...s,status,runId:runOK(d.run_id)?Number(d.run_id):null});
  }catch{save(id,{...s,status:'unknown'});}finally{inFlight=false;if(getCurrent()?.id===id)paint();schedule(id);}
 }
 function attach(j){paint();const s=read(j.id);if(s&&shaOK(s.sha)&&['waiting','running'].includes(s.status)){schedule(j.id);}}
 function begin(j,keys){save(j.id,{status:'dispatching',keys:[...keys],startedAt:Date.now()});paint();}
 function accepted(j,d){const s=read(j.id);if(!s)return;if(!shaOK(d?.commit_sha)){save(j.id,{...s,status:'unknown'});paint();return;}save(j.id,{...s,status:'waiting',sha:d.commit_sha});paint();void check(j.id);}
 function uncertain(j){const s=read(j.id);if(s)save(j.id,{...s,status:'unknown'});paint();}
 return {attach,begin,accepted,uncertain,locked};
}
