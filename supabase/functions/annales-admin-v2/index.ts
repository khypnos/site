import {admin,env,AppError,json,cors} from './shared.ts';
import {cleanupJob,cleanupCandidate} from './cleanup.ts';
import {recordProvenance} from './provenance.ts';
import {publishQuiz} from './quiz_publish.ts';
import {unzipSync} from 'npm:fflate@0.8.2';
const REPO='khypnos/publi_khypnos',BRANCH='pipeline/annales',TABLE='annales_jobs_v2';
const PATHS={generate:'.github/workflows/admin-annales-generation-v2.yml',publish:'.github/workflows/admin-annales-publication-v2.yml'};
const uuid=(s:any)=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const key=(x:any)=>x.year+'-'+x.track;
function need(v:any,code:string,status=422):asserts v {if(!v)throw new AppError(status,code);}
function selection(v:any){need(Array.isArray(v)&&v.length>=1&&v.length<=4,'CHOISIR_1_A_4_EPREUVES');const seen=new Set();return v.map(x=>{need(Number.isInteger(x.year)&&x.year>=2000&&x.year<=2100&&['fondamentale','pratique'].includes(x.track),'SELECTION_INVALIDE');need(!seen.has(key(x)),'SELECTION_DUPLIQUEE');seen.add(key(x));return {year:x.year,track:x.track};});}
async function request(url:string,init:RequestInit,code:string){let r:Response;try{r=await fetch(url,{...init,signal:AbortSignal.timeout(25000)});}catch{throw new AppError(502,code+'_RESEAU');}return r;}
async function db(path:string,method='GET',body?:any){const token=env('SUPABASE_SERVICE_ROLE_KEY');const r=await request(env('SUPABASE_URL')+'/rest/v1/'+path,{method,headers:{apikey:token,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)})},'JOURNAL_V2');if(!r.ok){const e=await r.json().catch(()=>({}));throw new AppError(r.status===409?409:502,e.code==='23505'?'UN_TRAITEMENT_EST_DEJA_EN_COURS':'JOURNAL_V2_'+r.status);}return r.status===204?null:await r.json();}
async function job(id:any){need(uuid(id),'JOB_ID_INVALIDE',400);const rows=await db(TABLE+'?id=eq.'+id+'&select=*');need(rows.length===1,'TRAITEMENT_INTROUVABLE',404);return rows[0];}
async function patch(j:any,data:any,expected?:string){const rows=await db(TABLE+'?id=eq.'+j.id+'&status=eq.'+(expected??j.status)+'&updated_at=eq.'+encodeURIComponent(j.updated_at),'PATCH',{...data,updated_at:new Date().toISOString()});need(rows?.length===1,'ETAT_MODIFIE_RECHARGER',409);return rows[0];}
async function gh(path:string,method='GET',body?:any){const r=await request('https://api.github.com/repos/'+REPO+(path?'/'+path:''),{method,headers:{Authorization:'Bearer '+env('ANNALES_V2_GITHUB_TOKEN'),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})},'GITHUB');need(r.ok,'GITHUB_'+r.status,r.status===401||r.status===403?503:502);return r.status===204?null:await r.json();}
const marker=(action:string)=>'ci/annales-admin-v2/'+action+'-request.json';
function b64(s:string){let raw='';for(const b of new TextEncoder().encode(s))raw+=String.fromCharCode(b);return btoa(raw);}
async function dispatch(action:'generate'|'publish'|'publish-quiz',payload:any){
 const path=marker(action);const raw=await request('https://api.github.com/repos/'+REPO+'/contents/'+path+'?ref='+encodeURIComponent(BRANCH),{headers:{Authorization:'Bearer '+env('ANNALES_V2_GITHUB_TOKEN'),Accept:'application/vnd.github+json'}},'GITHUB');
 let sha:string|undefined;if(raw.ok)sha=(await raw.json()).sha;else need(raw.status===404,'LECTURE_DECLENCHEUR_REFUSEE',502);
 const r=await gh('contents/'+path,'PUT',{branch:BRANCH,message:'Annales V2 '+action+' '+payload.job_id+(payload.publication_id?' '+payload.publication_id:''),content:b64(JSON.stringify(payload)),...(sha?{sha}:{})});return r.commit.sha;
}
async function sha256(bytes:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes).buffer))).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function bytesLimited(r:Response,limit:number){need(r.ok,'ARTEFACT_ILLISIBLE',502);if(r.headers.has('content-length'))need(Number(r.headers.get('content-length'))<=limit,'ARTEFACT_TROP_VOLUMINEUX');const reader=r.body!.getReader();const parts:Uint8Array[]=[];let n=0;while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>limit){await reader.cancel();throw new AppError(422,'ARTEFACT_TROP_VOLUMINEUX');}parts.push(x.value);}const all=new Uint8Array(n);let offset=0;for(const b of parts){all.set(b,offset);offset+=b.length;}return all;}
async function archive(a:any){
 need(!a.expired,'ARTEFACT_EXPIRE');
 need(Number.isInteger(a.size_in_bytes)&&a.size_in_bytes>0&&a.size_in_bytes<=60_000_000,'ARTEFACT_TROP_VOLUMINEUX');
 need(/^sha256:[0-9a-f]{64}$/i.test(a.digest??''),'EMPREINTE_ARTEFACT_INVALIDE');
 const r=await request('https://api.github.com/repos/'+REPO+'/actions/artifacts/'+a.id+'/zip',{headers:{Authorization:'Bearer '+env('ANNALES_V2_GITHUB_TOKEN')},redirect:'manual'},'GITHUB');let data:Uint8Array;
 if(r.status===302){const u=new URL(r.headers.get('location')??'');need(u.protocol==='https:'&&(u.hostname.endsWith('.blob.core.windows.net')||u.hostname.endsWith('.actions.githubusercontent.com')),'HOTE_ARTEFACT_REFUSE');data=await bytesLimited(await request(u.href,{},'ARTEFACT'),60_000_000);}else data=await bytesLimited(r,60_000_000);
 need('sha256:'+await sha256(data)===a.digest,'ARTEFACT_MODIFIE');return data;
}
function extract(raw:Uint8Array,name:string,limit=1_000_000){
 need(name.length<250&&!name.split('/').includes('..')&&!name.startsWith('/'),'CHEMIN_ARTEFACT_REFUSE');
 let total=0,count=0;const found=unzipSync(raw,{filter:f=>{count++;total+=f.originalSize;need(count<=4000&&total<=300_000_000,'ZIP_LIMITES_DEPASSEES');if(f.name===name){need(f.originalSize<=limit,'FICHIER_TROP_VOLUMINEUX');return true;}return false;}});
 need(found[name],'FICHIER_ABSENT_DE_L_ARTEFACT');return found[name];
}
function parse(raw:Uint8Array,name:string){return JSON.parse(new TextDecoder().decode(extract(raw,name)));}
function validateManifest(m:any,j:any,run:any){
 need(m.schema===1&&m.job_id===j.id&&m.commit===j.generation_sha&&m.run_id===run.id&&m.attempt===run.run_attempt,'MANIFESTE_INCOHERENT');
 need(JSON.stringify(m.selection)===JSON.stringify(j.selection)&&Array.isArray(m.items)&&m.items.length===j.selection.length,'SELECTION_ARTEFACT_INCOHERENTE');const seen=new Set();
 for(const i of m.items){need(j.selection.some((x:any)=>key(x)===key(i))&&!seen.has(key(i)),'EPREUVE_ARTEFACT_INATTENDUE');seen.add(key(i));need(i.key===key(i)&&['generated','failed'].includes(i.status),'RESULTAT_INVALIDE');if(i.status==='generated'){
  need(uuid(i.baseline?.page_id)&&typeof i.drive?.id==='string'&&typeof i.drive?.folder_id==='string'&&typeof i.drive?.version==='string'&&/^[0-9a-f]{64}$/i.test(i.drive?.sha256),'PROVENANCE_INCOMPLETE');
  need(Array.isArray(i.pdfs)&&i.pdfs.length>=1&&i.pdfs.length<=2&&i.pdfs.every((p:any)=>['enrichi','imprime'].includes(p.kind)),'PDF_ABSENT_OU_AMBIGU');
  if(m.output_mode==='enrichi')need(i.pdfs.length===1&&i.pdfs[0].kind==='enrichi','SORTIE_ENRICHI_SEULE_REQUISE');
  for(const kind of ['enrichi',...(i.pdfs.some((p:any)=>p.kind==='imprime')?['imprime']:[])]){const fs=i.pdfs.filter((p:any)=>p.kind===kind);need(fs.length===1,'PDF_ABSENT_OU_AMBIGU');const p=fs[0];need(p.path.startsWith('items/'+key(i)+'/generation/out/'+i.year+'_'+i.track+'_'+kind+'_')&&p.path.endsWith('.pdf')&&!p.path.split('/').includes('..')&&Number.isInteger(p.bytes)&&p.bytes>0&&p.bytes<=20_000_000&&/^[0-9a-f]{64}$/.test(p.sha256),'PDF_INVALIDE');}
 }}
}
async function runFor(sha:string,action:'generate'|'publish'){
 const data=await gh('actions/runs?branch='+encodeURIComponent(BRANCH)+'&head_sha='+sha+'&per_page=30');const runs=data.workflow_runs.filter((r:any)=>r.head_sha===sha&&r.head_branch===BRANCH&&r.path===PATHS[action]);need(runs.length<=1,'PLUSIEURS_RUNS_INATTENDUS',409);return runs[0]??null;
}
async function artifactFor(run:any,name:string){const xs=(await gh('actions/runs/'+run.id+'/artifacts?per_page=100')).artifacts.filter((a:any)=>a.name===name&&!a.expired);need(xs.length===1,'ARTEFACT_ABSENT_OU_EXPIRE');need(xs[0].workflow_run?.id===run.id,'RUN_ARTEFACT_INCOHERENT');return xs[0];}
async function resolveUnknown(j:any){
 const action=j.publication_id?'publish':'generate';const message='Annales V2 '+action+' '+j.id+(j.publication_id?' '+j.publication_id:'');
 const commits=await gh('commits?sha='+encodeURIComponent(BRANCH)+'&path='+marker(action)+'&per_page=10');const match=commits.find((c:any)=>c.commit.message===message);if(!match)return j;
 return patch(j,action==='generate'?{status:'generation_queued',generation_sha:match.sha}:{status:'publication_queued',publication_sha:match.sha},j.status);
}
const START_GRACE_MS=5*60*1000;
const START_UNCONFIRMED='DEMARRAGE_GITHUB_NON_CONFIRME';
function oldEnough(j:any){return Number.isFinite(Date.parse(j.created_at))&&Date.now()-Date.parse(j.created_at)>=START_GRACE_MS;}
async function missingStart(j:any){
 // Keep the global active lock: elapsed time alone never authorizes a new job.
 if(!j.publication_id&&oldEnough(j)&&j.error_code!==START_UNCONFIRMED)return patch(j,{error_code:START_UNCONFIRMED});
 return j;
}
async function cancelGeneration(id:any,confirmed:any,user:any){
 need(confirmed===true,'CONFIRMER_ABANDON_DEMANDE');
 let j=await job(id);
 if(j.status==='generation_cancelled')return j; // Idempotent after a lost response.
 need(!j.publication_id&&['dispatching','submission_unknown','generation_queued'].includes(j.status),'ABANDON_NON_AUTORISE_DANS_CET_ETAT',409);
 need(oldEnough(j),'DEMARRAGE_TROP_RECENT_ATTENDRE',409);
 if(!j.generation_sha){j=await resolveUnknown(j);need(j.generation_sha,'SOUMISSION_NON_RECONCILIEE_ABANDON_REFUSE',409);}
 // Recheck GitHub now; an API error is NOT proof that no run exists.
 const run=await runFor(j.generation_sha,'generate');
 need(!run&&!j.generation_run_id,'EXECUTION_GITHUB_PRESENTE_ACTUALISER_OU_ANNULER_DANS_GITHUB',409);
 // A late run may still compute, but this tombstone is never synchronized/imported,
 // and the existing publication status gate forbids publishing its artefacts.
 return patch(j,{status:'generation_cancelled',error_code:'DEMANDE_ABANDONNEE_SANS_RUN_CONFIRME',cancelled_at:new Date().toISOString(),cancelled_by:user.id,viewed_hashes:{}});
}
async function sync(j:any):Promise<any>{
 if(j.status==='submission_unknown'||j.status==='dispatching'){const resolved=await resolveUnknown(j);return resolved.status!==j.status?sync(resolved):missingStart(resolved);}
 if(['generation_queued','generating'].includes(j.status)){
  const run=await runFor(j.generation_sha,'generate');if(!run)return missingStart(j);
  if(run.status!=='completed')return patch(j,{status:run.status==='in_progress'?'generating':'generation_queued',generation_run_id:run.id,error_code:null});
  if(run.conclusion!=='success'){
   let error='GENERATION_ECHOUEE_'+run.conclusion,manifest=null;
   try{const a=await artifactFor(run,'annales-admin-v2-'+j.id),raw=await archive(a);
    try{const m=parse(raw,'review-manifest.json');validateManifest(m,j,run);manifest=m;}catch{/* Failure may have preceded manifest creation. */}
    for(const file of ['failure.json','drive-manifest.json'])try{const diagnostic=parse(raw,file);if(typeof diagnostic.error==='string')error=diagnostic.error.slice(0,1500);}catch{/* Optional diagnostic. */}
   }catch(e){if(e instanceof AppError&&e.status>=500)throw e;}
   return patch(j,{status:'generation_failed',generation_run_id:run.id,error_code:error,manifest});
  }
  let a:any,m:any;
  try{
   a=await artifactFor(run,'annales-admin-v2-'+j.id);m=parse(await archive(a),'review-manifest.json');validateManifest(m,j,run);
  }catch(e){
   // Only a completed run with an objectively oversized archive is terminal here.
   // Network errors and all other uncertain outcomes retain the active lock.
   if(e instanceof AppError&&e.code==='ARTEFACT_TROP_VOLUMINEUX')return patch(j,{status:'generation_failed',generation_run_id:run.id,generation_attempt:run.run_attempt,error_code:'RESULTAT_TROP_VOLUMINEUX_APERCUS_NON_IMPORTES'});
   throw e;
  }
  return patch(j,{status:'awaiting_review',generation_run_id:run.id,generation_attempt:run.run_attempt,artifact_id:a.id,artifact_sha256:a.digest.slice(7),manifest:m,error_code:null});
 }
 if(['publication_queued','publishing'].includes(j.status)){
  const run=await runFor(j.publication_sha,'publish');if(!run)return j;
  if(run.status!=='completed')return patch(j,{status:run.status==='in_progress'?'publishing':'publication_queued',publication_run_id:run.id});
  try{
   const a=await artifactFor(run,'annales-publication-v2-'+j.publication_id);const raw=await archive(a);let receipt;
   try{receipt=parse(raw,'receipt.json');}catch{const failure=parse(raw,'failure.json');return patch(j,{status:'publication_attention',publication_run_id:run.id,error_code:failure.error??'PUBLICATION_NON_CONFIRMEE'});}
   need(receipt.job_id===j.id&&receipt.publication_id===j.publication_id,'RECU_INCOHERENT');const done=new Set<string>(j.published_keys);
   for(const x of receipt.items??[])if(['published','already_identical'].includes(x.status))done.add(x.key);
   const all=j.manifest.items.filter((x:any)=>x.status==='generated').every((x:any)=>done.has(x.key));
   const status=receipt.status==='published'?(all?'published':'partially_published'):receipt.status==='published_cache_pending'?'published_cache_pending':'publication_attention';
   return patch(j,{status,publication_run_id:run.id,receipt,published_keys:[...done],error_code:status==='publication_attention'?'PUBLICATION_A_CONTROLER':null});
  }catch(e){if(e instanceof AppError&&(e.code==='RECU_INCOHERENT'||e.status>=500||e.status===409))throw e;return patch(j,{status:'publication_attention',publication_run_id:run.id,error_code:'RECU_ABSENT_CONSULTER_GITHUB_AVANT_REPRISE'});}
 }
 return j;
}
async function checkedArchive(j:any){
 const run=await gh('actions/runs/'+j.generation_run_id);need(run.run_attempt===j.generation_attempt&&run.head_sha===j.generation_sha&&run.head_branch===BRANCH&&run.path===PATHS.generate&&run.conclusion==='success','GENERATION_CHANGE_DEPUIS_RELECTURE');
 const a=await gh('actions/artifacts/'+j.artifact_id);need(a.workflow_run?.id===j.generation_run_id&&a.name==='annales-admin-v2-'+j.id&&a.digest==='sha256:'+j.artifact_sha256,'ARTEFACT_CHANGE');return archive(a);
}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors(req)});
 try{
  need(['GET','POST'].includes(req.method),'METHODE_NON_AUTORISEE',405);const user=await admin(req);const u=new URL(req.url);const action=u.searchParams.get('action');
  if(req.method==='GET'&&action==='list'){
   const rows=await db(TABLE+'?select=*&status=neq.cleaned&order=created_at.desc&limit=20');return json(req,{jobs:rows});
  }
  if(req.method==='GET'&&action==='cleanup-plan'){const rows=await db(TABLE+'?select=id,status,selection,created_at,updated_at,generation_run_id,manifest,published_keys,error_code&status=neq.cleaned&order=created_at.desc&limit=101');return json(req,{jobs:rows.slice(0,100).map(cleanupCandidate),has_more:rows.length>100});}
  if(req.method==='GET'&&action==='job'){const j=await sync(await job(u.searchParams.get('id')));await recordProvenance(j,{gh,db});return json(req,{job:j});}
  if(req.method==='GET'&&action==='progress'){
   const j=await job(u.searchParams.get('id'));const publication=['publication_queued','publishing','published_cache_pending','published','partially_published','publication_attention'].includes(j.status)||(j.status==='submission_unknown'&&j.publication_id);
   const id=publication?j.publication_run_id:j.generation_run_id;
   if(!id)return json(req,{progress:null,checked_at:new Date().toISOString()});
   const run=await gh('actions/runs/'+id);need(run.head_branch===BRANCH&&run.head_sha===(publication?j.publication_sha:j.generation_sha)&&run.path===PATHS[publication?'publish':'generate'],'RUN_SUIVI_INCOHERENT',409);
   const data=await gh('actions/runs/'+id+'/jobs?filter=latest&per_page=10');
   const steps=(data.jobs??[]).flatMap((x:any)=>(x.steps??[]).slice(0,50).map((s:any)=>({name:s.name,status:s.status,conclusion:s.conclusion,started_at:s.started_at,completed_at:s.completed_at})));
   return json(req,{progress:{run_id:id,phase:publication?'publication':'generation',status:run.status,conclusion:run.conclusion,started_at:run.run_started_at,steps},checked_at:new Date().toISOString()});
  }
  if(req.method==='GET'&&action==='preview'){
   let j=await job(u.searchParams.get('id'));need(['awaiting_review','partially_published','published','published_cache_pending','publication_attention'].includes(j.status),'GENERATION_NON_TERMINEE');need(j.manifest,'GENERATION_NON_TERMINEE');const item=j.manifest.items.find((x:any)=>x.key===u.searchParams.get('key')&&x.status==='generated');need(item,'EPREUVE_NON_GENEREE');const kind=u.searchParams.get('kind');need(['enrichi','imprime'].includes(kind??''),'TYPE_PDF_INVALIDE');const p=item.pdfs.find((x:any)=>x.kind===kind);need(p,'PDF_NON_GENERE');
   const data=extract(await checkedArchive(j),p.path,20_000_000);need(data.length===p.bytes&&await sha256(data)===p.sha256&&new TextDecoder().decode(data.slice(0,5))==='%PDF-','PDF_MODIFIE');
   if(kind==='enrichi')j=await patch(j,{viewed_hashes:{...j.viewed_hashes,[item.key]:p.sha256}});
   return new Response(new Uint8Array(data).buffer,{headers:{...cors(req),'Content-Type':'application/pdf','Content-Disposition':'inline; filename="'+p.path.split('/').at(-1)+'"'}});
  }
  need(req.method==='POST','ACTION_INVALIDE',400);const text=await req.text();need(text.length<=20000,'REQUETE_TROP_VOLUMINEUSE',413);const body=JSON.parse(text);
  if(action==='cleanup'){await recordProvenance(await job(body.id),{gh,db});return json(req,await cleanupJob(body,user,{job,patch,db,gh,request}));}
  if(action==='cancel-generation'){return json(req,{job:await cancelGeneration(body.id,body.confirm_abandon,user)});}
  if(action==='generate'){
   need(uuid(body.id),'ID_REQUETE_INVALIDE');const xs=selection(body.selection);
   const existing=await db(TABLE+'?id=eq.'+body.id+'&select=*');if(existing.length){need(existing[0].created_by===user.id&&JSON.stringify(existing[0].selection)===JSON.stringify(xs),'ID_REUTILISE_DIFFEREMMENT',409);return json(req,{job:existing[0]});}
   need((await gh('')).private===true,'DEPOT_NON_PRIVE');const catalog=await db('annales_cache_v2?select=annee_session');need(xs.every(x=>catalog.some((r:any)=>r.annee_session===x.year)),'ANNEE_ABSENTE_DU_CATALOGUE');
   let j=(await db(TABLE,'POST',{id:body.id,created_by:user.id,selection:xs,status:'dispatching'}))[0];
   try{const sha=await dispatch('generate',{schema:1,action:'generate',job_id:j.id,selection:xs,requested_by:user.id});j=await patch(j,{status:'generation_queued',generation_sha:sha});}catch{j=await patch(j,{status:'submission_unknown',error_code:'SOUMISSION_A_RECONCILIER_NE_PAS_RELANCER'});}
   return json(req,{job:j},202);
  }
  if(action==='publish'){
   let j=await job(body.id);await recordProvenance(j,{gh,db});need(['awaiting_review','partially_published'].includes(j.status),'PUBLICATION_NON_AUTORISEE_DANS_CET_ETAT',409);need(body.review_confirmed===true,'CONFIRMER_LA_RELECTURE');const keys=body.keys;need(Array.isArray(keys)&&keys.length>=1&&new Set(keys).size===keys.length,'SELECTION_PUBLICATION_INVALIDE');
   const items=keys.map((k:string)=>{const x=j.manifest.items.find((i:any)=>i.key===k&&i.status==='generated');need(x&&!j.published_keys.includes(k),'EPREUVE_NON_PUBLIABLE');const hash=x.pdfs.find((p:any)=>p.kind==='enrichi').sha256;need(j.viewed_hashes[k]===hash&&body.reviewed_hashes?.[k]===hash,'OUVRIR_ET_RELIRE_CHAQUE_ENRICHI');need(!x.baseline.sha256||x.baseline.sha256===hash||body.confirm_replace===true,'CONFIRMER_LE_REMPLACEMENT');return x;});
   await checkedArchive(j);const id=crypto.randomUUID(),prior=j.status;j=await patch(j,{status:'publication_queued',publication_id:id,publication_sha:null,receipt:null,error_code:null},prior);
   try{const sha=await dispatch('publish',{schema:1,action:'publish',job_id:j.id,publication_id:id,selection:items.map((x:any)=>({year:x.year,track:x.track})),source_run_id:j.generation_run_id,source_attempt:j.generation_attempt,source_commit:j.generation_sha,artifact_id:j.artifact_id,artifact_sha256:j.artifact_sha256,reviewed_hashes:body.reviewed_hashes,reviewed_by:user.id,reviewed_at:new Date().toISOString()});j=await patch(j,{publication_sha:sha});}catch{j=await patch(j,{status:'submission_unknown',error_code:'SOUMISSION_A_RECONCILIER_NE_PAS_RELANCER'});}
   return json(req,{job:j},202);
  }
  if(action==='retry-refresh'){
   let j=await job(body.id);need(j.status==='published_cache_pending','AUCUN_REFRESH_EN_ATTENTE',409);
   const r=await request(env('SUPABASE_URL')+'/functions/v1/refresh-annales-cache-v2',{method:'POST',headers:{Authorization:req.headers.get('authorization')!}},'REFRESH_V2');need(r.ok&&(await r.json()).ok===true,'REFRESH_ECHOUE_PDF_DEJA_PUBLIES',502);
   const all=j.manifest.items.filter((x:any)=>x.status==='generated').every((x:any)=>j.published_keys.includes(x.key));j=await patch(j,{status:all?'published':'partially_published',receipt:{...j.receipt,status:'published',cache_refreshed:true}});return json(req,{job:j});
  }
  if (action === 'publish-quiz') {
  return json(req, await publishQuiz(body, user, { job, recordProvenance, checkedArchive, gh, db, request }), 202)}
  throw new AppError(400,'ACTION_INVALIDE');
 }catch(e){const status=e instanceof AppError?e.status:500;const code=e instanceof AppError?e.code:'ERREUR_INTERNE_ADMIN_V2';console.error(JSON.stringify({status,code}));return json(req,{error:code},status);}
});
