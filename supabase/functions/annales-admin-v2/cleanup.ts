// Temporary artefacts only. Never calls Notion, Drive, Storage, or a workflow trigger.
import {AppError,env} from './shared.ts';
const REPO='khypnos/publi_khypnos',BRANCH='pipeline/annales';
const paths={generate:'.github/workflows/admin-annales-generation-v2.yml',publish:'.github/workflows/admin-annales-publication-v2.yml'};
const eligible=new Set(['awaiting_review','partially_published','published','generation_failed','cleanup_pending']);
const need=(v:unknown,c:string,s=409)=>{if(!v)throw new AppError(s,c)};
type Deps={job:(id:any)=>Promise<any>,patch:(j:any,d:any)=>Promise<any>,db:(p:string,m?:string,b?:any)=>Promise<any>,gh:(p:string,m?:string,b?:any)=>Promise<any>,request:(u:string,i:RequestInit,c:string)=>Promise<Response>};
export function unpublished(j:any):boolean{return j.error_code==='RESULTAT_TROP_VOLUMINEUX_APERCUS_NON_IMPORTES'||(j.manifest?.items??[]).some((i:any)=>i.status==='generated'&&!(j.published_keys??[]).includes(i.key));}
export function cleanupCandidate(j:any){return {id:j.id,status:j.status,selection:j.selection,created_at:j.created_at,updated_at:j.updated_at,eligible:eligible.has(j.status),has_unpublished:unpublished(j),generation_run_id:j.generation_run_id,reason:eligible.has(j.status)?null:'ETAT_PROTEGE'};}
function checkedRun(r:any,j:any,phase:'generate'|'publish'){
 need(Number.isSafeInteger(Number(r.id))&&Number(r.id)>0,'RUN_NETTOYAGE_INVALIDE');
 need(r.head_branch===BRANCH&&r.head_sha===(phase==='generate'?j.generation_sha:j.publication_sha)&&r.path===paths[phase],'RUN_NETTOYAGE_HORS_PERIMETRE');
 need(r.status==='completed','RUN_EN_COURS_NETTOYAGE_REFUSE');
}
async function artifacts(d:Deps,run:any,j:any,phase:'generate'|'publish'){
 const result=await d.gh('actions/runs/'+run.id+'/artifacts?per_page=100');
 need(Array.isArray(result.artifacts)&&Number.isInteger(result.total_count)&&result.total_count>=0&&result.total_count<=100&&result.artifacts.length===result.total_count,'LISTE_ARTEFACTS_INCOMPLETE');
 const name=phase==='generate'?'annales-admin-v2-'+j.id:'annales-publication-v2-'+j.publication_id;
 const owned=result.artifacts.filter((a:any)=>a.name===name);
 for(const a of owned)need(Number.isSafeInteger(Number(a.id))&&Number(a.id)>0&&Number(a.workflow_run?.id)===Number(run.id),'ARTEFACT_NETTOYAGE_HORS_PERIMETRE');
 return owned;
}
async function inventory(j:any,d:Deps){
 // No absence inferred from a GitHub error. Every target must have a completed,
 // correctly scoped run, even if the artefact has already expired or was deleted.
 need(j.generation_run_id&&/^[0-9a-f]{40}$/i.test(j.generation_sha??''),'RUN_GENERATION_NON_CONFIRME_NETTOYAGE_REFUSE');
 const runs:any[]=[];
 const gen=await d.gh('actions/runs/'+j.generation_run_id);checkedRun(gen,j,'generate');need(Number(gen.id)===Number(j.generation_run_id),'RUN_NETTOYAGE_INCOHERENT');runs.push({run:gen,phase:'generate'});
 if(j.publication_id){
  need(j.publication_run_id&&/^[0-9a-f]{40}$/i.test(j.publication_sha??''),'PUBLICATION_NON_CONFIRMEE_NETTOYAGE_REFUSE');
  const pub=await d.gh('actions/runs/'+j.publication_run_id);checkedRun(pub,j,'publish');need(Number(pub.id)===Number(j.publication_run_id),'RUN_NETTOYAGE_INCOHERENT');runs.push({run:pub,phase:'publish'});
 }
 const targets:any[]=[];
 for(const {run,phase} of runs)for(const a of await artifacts(d,run,j,phase))targets.push({artifact:a,run,phase});
 return {runs,targets};
}
export async function cleanupJob(body:any,user:any,d:Deps){
 need(body.confirm_cleanup===true,'CONFIRMER_NETTOYAGE',422);
 let j=await d.job(body.id);
 // A tiny tombstone blocks stale generation POST replay after heavy fields vanish.
 if(j.status==='cleaned')return {ok:true,id:j.id,already_cleaned:true,deleted_artifacts:0};
 need(eligible.has(j.status),'ETAT_PROTEGE_NETTOYAGE_REFUSE');
 need(typeof body.expected_updated_at==='string'&&body.expected_updated_at===j.updated_at,'LISTE_NETTOYAGE_PERIMEE_RECHARGER');
 need(!unpublished(j)||body.discard_unpublished===true,'CONFIRMER_PERTE_APERCUS_NON_PUBLIES',422);
 // Preflight before taking the irreversible publication lock.
 await inventory(j,d);
 j=await d.patch(j,{status:'cleanup_pending',error_code:null});
 let deleted=0;
 try{
  // Re-read all GitHub state AFTER the CAS; publish can no longer start on this job.
  const plan=await inventory(j,d);
  for(const {artifact,run,phase} of plan.targets){
   const latest=await d.gh('actions/runs/'+run.id);checkedRun(latest,j,phase);
   const r=await d.request('https://api.github.com/repos/'+REPO+'/actions/artifacts/'+artifact.id,{method:'DELETE',headers:{Authorization:'Bearer '+env('ANNALES_V2_GITHUB_TOKEN'),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}},'NETTOYAGE_GITHUB');
   if(r.status===204){deleted++;continue;}
   // 404 is not automatically success: read permission may exist without DELETE permission.
   if(r.status===404){const remaining=await artifacts(d,latest,j,phase);if(!remaining.some((a:any)=>Number(a.id)===Number(artifact.id)))continue;}
   throw new AppError(502,'NETTOYAGE_GITHUB_'+r.status);
  }
  for(const {run,phase} of plan.runs){const latest=await d.gh('actions/runs/'+run.id);checkedRun(latest,j,phase);need((await artifacts(d,latest,j,phase)).length===0,'ARTEFACTS_ENCORE_PRESENTS',502);}
  j=await d.patch(j,{status:'cleaned',manifest:null,receipt:null,viewed_hashes:{},published_keys:[],artifact_id:null,artifact_sha256:null,generation_sha:null,generation_run_id:null,generation_attempt:null,publication_id:null,publication_sha:null,publication_run_id:null,error_code:null,cleaned_at:new Date().toISOString(),cleaned_by:user.id});
  return {ok:true,id:j.id,deleted_artifacts:deleted};
 }catch(e){
  const code=e instanceof AppError?e.code:'NETTOYAGE_INCOMPLET';
  // Never restore a publishable status after a possibly partial DELETE.
  try{await d.patch(j,{error_code:code});}catch{/* A later fresh GET is authoritative. */}
  throw e;
 }
}
