// Only server-validated jobs and their receipts can update durable source provenance.
import {AppError} from './shared.ts';
type Deps={gh:(p:string)=>Promise<any>,db:(p:string,m?:string,b?:any)=>Promise<any>};
const branch='pipeline/annales';
const paths={generation:'.github/workflows/admin-annales-generation-v2.yml',publication:'.github/workflows/admin-annales-publication-v2.yml'};
function date(s:any){return typeof s==='string'&&Number.isFinite(Date.parse(s));}
function validItem(i:any){return Number.isInteger(i?.year)&&i.year>=2000&&i.year<=2100&&['fondamentale','pratique'].includes(i.track)&&i.key===i.year+'-'+i.track&&typeof i.drive?.id==='string'&&i.drive.id.length>0&&i.drive.id.length<=256&&date(i.drive.modifiedTime);}
function verifiedRun(run:any,j:any,phase:'generation'|'publication'){
 const sha=phase==='generation'?j.generation_sha:j.publication_sha;
 const id=phase==='generation'?j.generation_run_id:j.publication_run_id;
 if(Number(run.id)!==Number(id)||run.head_sha!==sha||run.head_branch!==branch||run.path!==paths[phase]||run.status!=='completed'||!date(run.updated_at))throw new AppError(409,'RUN_PROVENANCE_INCOHERENT');
 if(phase==='generation'&&run.conclusion!=='success')throw new AppError(409,'GENERATION_PROVENANCE_NON_VALIDEE');
 return run.updated_at;
}
export async function recordProvenance(j:any,d:Deps){
 const m=j?.manifest;if(!m||!Array.isArray(m.items)||m.job_id!==j.id)return;
 const items=m.items.filter((i:any)=>i.status==='generated'&&validItem(i)&&Array.isArray(i.pdfs));
 if(!items.length)return;
 if(j.generation_run_id&&j.generation_sha){
  const completed=verifiedRun(await d.gh('actions/runs/'+j.generation_run_id),j,'generation');
  for(const i of items){
   const pdf=i.pdfs.filter((x:any)=>x.kind==='enrichi'&&/^[0-9a-f]{64}$/.test(x.sha256??''));
   if(pdf.length!==1)continue;
   await d.db('rpc/annales_record_source_v2','POST',{p_year:i.year,p_track:i.track,p_phase:'generation',p_drive_id:i.drive.id,p_source_modified:i.drive.modifiedTime,p_completed_at:completed,p_job_id:j.id,p_pdf_sha256:pdf[0].sha256});
  }
 }
 const receipt=j.receipt;
 if(!receipt||receipt.job_id!==j.id||receipt.publication_id!==j.publication_id||!Array.isArray(receipt.items)||!j.publication_run_id||!j.publication_sha)return;
 const done=receipt.items.filter((r:any)=>['published','already_identical'].includes(r.status));
 if(!done.length)return;
 const completed=verifiedRun(await d.gh('actions/runs/'+j.publication_run_id),j,'publication');
 for(const r of done){
  const matches=items.filter((i:any)=>i.key===r.key);if(matches.length!==1)continue;
  const i=matches[0],pdf=i.pdfs.find((x:any)=>x.kind==='enrichi');
  if(!pdf||r.after_sha256!==pdf.sha256)continue;
  await d.db('rpc/annales_record_source_v2','POST',{p_year:i.year,p_track:i.track,p_phase:'publication',p_drive_id:i.drive.id,p_source_modified:i.drive.modifiedTime,p_completed_at:completed,p_job_id:j.id,p_pdf_sha256:null});
 }
}
