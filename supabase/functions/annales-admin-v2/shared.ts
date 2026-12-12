// V2 SANDBOX ONLY. No production table, token fallback, or automatic student rollout.
export const DATA_SOURCE = "97a885c9-a54d-4748-b87f-8fe63878ced9";
export const DATABASE = "c2e06bdb-8edd-43ec-9fe7-d3972d2f89eb";
export const TABLE = "annales_cache_v2";
export class AppError extends Error { constructor(public status:number, public code:string) {super(code);} }
export function env(name:string):string { const v=Deno.env.get(name)?.trim(); if(!v) throw new AppError(503,`CONFIGURATION_MANQUANTE_${name}`); return v; }
export function cors(req:Request) { return {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-refresh-secret", "Access-Control-Allow-Methods":"GET, POST, OPTIONS", "Cache-Control":"no-store", "Vary":"Origin"}; }
export function json(req:Request,data:unknown,status=200) {return new Response(JSON.stringify(data),{status,headers:{...cors(req),"Content-Type":"application/json; charset=utf-8"}});}
export function endpoint(method:string, handler:(r:Request)=>Promise<unknown>) { return async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors(req)});
 try { if(req.method!==method)throw new AppError(405,'METHODE_NON_AUTORISEE'); return json(req,await handler(req)); }
 catch(e) { const known=e instanceof AppError; const status=known?e.status:500; const code=known?e.code:'ERREUR_INTERNE_V2'; console.error(JSON.stringify({status,code})); return json(req,{error:code},status); }
 }; }
async function remote(url:string,init:RequestInit,code:string) {
 let res:Response; try {res=await fetch(url,{...init,signal:AbortSignal.timeout(20000)});} catch {throw new AppError(502,code+'_RESEAU');}
 if(!res.ok) throw new AppError(res.status===429?503:502,code+'_'+res.status);
 try{return await res.json();}catch{throw new AppError(502,code+'_REPONSE_INVALIDE');}
}
export async function admin(req:Request) {
 const authorization=req.headers.get('authorization'); if(!authorization?.startsWith('Bearer '))throw new AppError(401,'AUTHENTIFICATION_REQUISE');
 const ids=env('ANNALES_V2_ADMIN_USER_IDS').split(',').map(x=>x.trim());
 const url=env('SUPABASE_URL'); const key=env('SUPABASE_ANON_KEY');
 let res:Response; try {res=await fetch(url+'/auth/v1/user',{headers:{apikey:key,authorization},signal:AbortSignal.timeout(15000)});}catch{throw new AppError(503,'AUTH_INDISPONIBLE');}
 if(!res.ok)throw new AppError(401,'SESSION_INVALIDE'); const user=await res.json();
 if(!user.id || !ids.includes(user.id))throw new AppError(403,'APERCU_V2_RESERVE_ADMIN');
 return {id:user.id,email:user.email??null};
}
export async function refreshAuth(req:Request) {
 const supplied=req.headers.get('x-refresh-secret');
 if(supplied) {
  const expected=env('ANNALES_V2_REFRESH_SECRET');
  const digest=async(s:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  const [a,b]=await Promise.all([digest(supplied),digest(expected)]); let diff=0; for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
  if(diff!==0)throw new AppError(401,'SECRET_REFRESH_INVALIDE'); return;
 }
 await admin(req);
}
export function db(path:string,method='GET',body?:unknown) {
 const key=env('SUPABASE_SERVICE_ROLE_KEY');
 return remote(env('SUPABASE_URL')+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})},'SUPABASE_V2');
}
export function notion(path:string,method='GET',body?:unknown) {
 return remote('https://api.notion.com/v1/'+path,{method,headers:{Authorization:'Bearer '+env('NOTION_ANNALES_V2_TOKEN'),'Notion-Version':'2026-03-11','Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})},'NOTION_V2');
}
export async function paginate(path:string,method='GET') {
 const all:any[]=[]; let cursor:string|undefined; const seen=new Set<string>();
 for(let i=0;i<100;i++) {
  const query=method==='GET'?'?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''):'';
  const data=await notion(path+query,method,method==='POST'?{page_size:100,...(cursor?{start_cursor:cursor}:{})}:undefined);
  if(!Array.isArray(data.results))throw new AppError(502,'NOTION_LISTE_INVALIDE'); all.push(...data.results);
  if(!data.has_more)return all;
  if(!data.next_cursor||seen.has(data.next_cursor))throw new AppError(502,'NOTION_PAGINATION_INVALIDE'); cursor=data.next_cursor; seen.add(cursor!);
 }
 throw new AppError(502,'NOTION_LIMITE_PAGINATION');
}
export function assertPage(page:any) {
 if(page.archived||page.in_trash||page.parent?.type!=='data_source_id'||page.parent.data_source_id!==DATA_SOURCE)throw new AppError(404,'ANNALE_HORS_SANDBOX_OU_ARCHIVEE');
}
export function integer(v:any,nullable=false):number|null {if(nullable&&v==null)return null;if(!Number.isInteger(v)||v<1900||v>2200)throw new AppError(422,'ANNEE_OU_PROMOTION_INVALIDE');return v;}
export function files(props:any,name:string):any[] {
 if(props[name]?.type!=='files'||!Array.isArray(props[name].files))throw new AppError(422,'PROPRIETE_PDF_INVALIDE');
 const fs=props[name].files; if(fs.length>1)throw new AppError(422,'PLUSIEURS_PDF_DANS_UNE_EPREUVE');
 for(const f of fs) {
  if(f.type!=='file'||!f.file?.url?.startsWith('https://')||!/\.pdf$/i.test(f.name??''))throw new AppError(422,'PDF_NOTION_HEBERGE_REQUIS');
  if(/imprim[eé]/i.test(f.name)||!/enrichi/i.test(f.name))throw new AppError(422,'SEUL_PDF_ENRICHI_AUTORISE');
 }
 return fs;
}
export function metadata(page:any) {
 assertPage(page); const p=page.properties;
 if(!p||p['Annale']?.type!=='title'||p['Année de session']?.type!=='number'||p['Promotion min. requise']?.type!=='number'||p['Statut']?.type!=='select'||p['Dernière mise à jour']?.type!=='date')throw new AppError(422,'SCHEMA_ANNALES_V2_INVALIDE');
 const titre=p.Annale.title.map((r:any)=>r.plain_text??r.text?.content??'').join(''); if(!titre.trim())throw new AppError(422,'TITRE_ANNALE_VIDE');
 const statuses:Record<string,string>={'Disponible':'disponible','En cours':'en_cours','Non disponible':'non_disponible'};
 const statut=statuses[p.Statut.select?.name]; if(!statut)throw new AppError(422,'STATUT_ANNALE_INVALIDE');
 const date=p['Dernière mise à jour'].date?.start??null; if(date!==null&&!Number.isFinite(Date.parse(date)))throw new AppError(422,'DATE_PUBLICATION_INVALIDE');
 return {notion_page_id:page.id,annee_session:integer(p['Année de session'].number),titre,annee_acces_min:integer(p['Promotion min. requise'].number,true),statut,derniere_mise_a_jour:date,has_pdf_fondamentale:files(p,'PDF fondamentale').length===1,has_pdf_pratique:files(p,'PDF pratique').length===1};
}
// Kept explicit for student-mode implementation/tests. Pilot endpoints do NOT open student access.
export function studentHasAccess(student:any,row:any) {
 return student?.active===true && Array.isArray(student.plans)&&student.plans.some((p:string)=>['ve_annales','ve_complete'].includes(p))&&Number.isInteger(student.annee_promo)&&Number.isInteger(row.annee_acces_min)&&student.annee_promo>=row.annee_acces_min;
}
function rich(arr:any[]=[]) {return arr.map(r=>({text:r.plain_text??r.text?.content??'',bold:r.annotations?.bold??false,italic:r.annotations?.italic??false,code:r.annotations?.code??false,strike:r.annotations?.strikethrough??false,href:r.href??r.text?.link?.url??null}));}
export function pdfCards(page:any) {
 return [['PDF fondamentale','Épreuve fondamentale'],['PDF pratique','Épreuve pratique']].flatMap(([prop,label])=>files(page.properties,prop).map(f=>({type:'pdf',url:f.file.url,name:f.name,caption:[{text:label}],expires_at:f.file.expiry_time??null})));
}
export async function resources(pageId:string) {
 const warnings=new Set<string>(); let count=0;
 async function visit(id:string,depth:number):Promise<any[]> {
  if(depth>8)throw new AppError(422,'RESSOURCES_TROP_IMBRIQUEES');
  const blocks=await paginate('blocks/'+id+'/children'); const result:any[]=[];
  for(const b of blocks) {
   if(++count>2000)throw new AppError(422,'RESSOURCES_TROP_NOMBREUSES'); const d=b[b.type]??{}; const text=rich(d.rich_text);
   const simple:Record<string,string>={heading_1:'h1',heading_2:'h2',heading_3:'h3',paragraph:'p',bulleted_list_item:'li_bullet',numbered_list_item:'li_number',quote:'quote'};
   if(simple[b.type])result.push({type:simple[b.type],text});
   else if(b.type==='divider')result.push({type:'hr'});
   else if(b.type==='code')result.push({type:'code',text,language:d.language??'text'});
   else if(b.type==='callout')result.push({type:'callout',text,icon:d.icon?.emoji??'💡'});
   else if(b.type==='toggle'){result.push({type:'toggle',text,children:b.has_children?await visit(b.id,depth+1):[]});continue;}
   else if(['pdf','file','image'].includes(b.type)) {
    const url=d.type==='file'?d.file?.url:d.external?.url;
    if(!url?.startsWith('https://'))throw new AppError(422,'RESSOURCE_URL_INVALIDE');
    result.push({type:b.type==='image'?'image':'pdf',url,name:d.name??'document.pdf',caption:rich(d.caption),expires_at:d.file?.expiry_time??null});
   } else if(['bookmark','embed','link_preview'].includes(b.type)){const caption=rich(d.caption);result.push({type:'link',url:d.url,title:caption.map(r=>r.text).join('')||null});}
   else if(b.type==='video')result.push({type:'video',block_id:b.id,external:d.external?.url??null,caption:rich(d.caption)});
   else if(!['column','column_list'].includes(b.type))warnings.add('BLOC_NON_PRIS_EN_CHARGE_'+b.type);
   if(b.has_children)result.push(...await visit(b.id,depth+1));
  }
  return result;
 }
 const content=await visit(pageId,0);return {content,warnings:[...warnings]};
}
