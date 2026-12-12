const fs=require('fs'),strip=require('node:module').stripTypeScriptTypes,vm=require('vm'),assert=require('assert');
const path=require('path'); const root=path.join(__dirname,'../supabase/functions/annales-admin-v2');
const src=fs.readFileSync(path.join(root,'index.ts'),'utf8');
const fn=src.slice(src.indexOf('async function sync('),src.indexOf('async function checkedArchive('));
const code=strip(fn+'\nthis.testSync=sync;');
class AppError extends Error {constructor(status,code){super(code);this.status=status;this.code=code;}}
async function test(){
 let r,patches=[],archiveError=null,run={id:42,status:'completed',conclusion:'success',run_attempt:1};
 const ctx={AppError,runFor:async()=>run,artifactFor:async()=>({id:101,digest:'sha256:'+'a'.repeat(64)}),archive:async()=>{if(archiveError)throw archiveError;return 'data'},parse:()=>({}),validateManifest:()=>{},patch:async(j,v)=>{patches.push(v);return {...j,...v}},missingStart:async j=>j,resolveUnknown:async j=>j};vm.createContext(ctx);vm.runInContext(code,ctx);
 const job={id:'abc',status:'generation_queued',generation_sha:'a',publication_id:null};
 archiveError=new AppError(422,'ARTEFACT_TROP_VOLUMINEUX');r=await ctx.testSync(job);assert.equal(r.status,'generation_failed');assert.equal(r.generation_run_id,42);assert.equal(r.error_code,'RESULTAT_TROP_VOLUMINEUX_APERCUS_NON_IMPORTES');
 patches=[];archiveError=new AppError(502,'ARTEFACT_RESEAU');await assert.rejects(()=>ctx.testSync(job));assert.equal(patches.length,0);
 patches=[];archiveError=null;r=await ctx.testSync(job);assert.equal(r.status,'awaiting_review');
 run={...run,status:'in_progress',conclusion:null};r=await ctx.testSync(job);assert.equal(r.status,'generating');
 const cleanup=fs.readFileSync(path.join(root,'cleanup.ts'),'utf8');let body=cleanup.slice(cleanup.indexOf('export function unpublished'),cleanup.indexOf('export function cleanupCandidate')).replace('export function','function');let vm2={};vm.createContext(vm2);vm.runInContext(strip(body+'\nthis.unpublished=unpublished;'),vm2);assert(vm2.unpublished({error_code:'RESULTAT_TROP_VOLUMINEUX_APERCUS_NON_IMPORTES'}));
 assert(src.includes("v.length<=4,'CHOISIR_1_A_4_EPREUVES'"));console.log('5 scénarios OK : limite, archive volumineuse, erreur réseau, succès, run actif et protection nettoyage.');
}
test().catch(e=>{console.error(e);process.exit(1)});
