// Read-only status endpoint. A successful dispatch is never treated as publication.
const REPO = 'khypnos/publi_khypnos';
const WORKFLOW = 'admin-annales-quiz-publish-v2.yml';
const BRANCH = 'pipeline/annales';
const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
};
function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {status, headers: HEADERS});
}
export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: HEADERS});
  if (req.method !== 'GET') return reply({error:'METHODE_NON_AUTORISEE'},405);
  try {
    const get = (name:string) => {const value=Deno.env.get(name)?.trim();if(!value)throw new Error('CONFIGURATION_MANQUANTE');return value;};
    const authorization=req.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) return reply({error:'AUTHENTIFICATION_REQUISE'},401);
    const userResponse=await fetch(get('SUPABASE_URL')+'/auth/v1/user', {headers:{apikey:get('SUPABASE_ANON_KEY'),authorization},signal:AbortSignal.timeout(15000)});
    if (!userResponse.ok) return reply({error:'SESSION_INVALIDE'},401);
    const user=await userResponse.json();
    if (!user.id || !get('ANNALES_V2_ADMIN_USER_IDS').split(',').map(s=>s.trim()).includes(user.id)) return reply({error:'ACCES_ADMIN_REQUIS'},403);
    const sha=new URL(req.url).searchParams.get('sha') ?? '';
    if (!/^[a-f0-9]{40}$/i.test(sha)) return reply({error:'REFERENCE_INVALIDE'},400);
    const url=new URL(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/runs`);
    url.searchParams.set('head_sha',sha); url.searchParams.set('branch',BRANCH); url.searchParams.set('event','push'); url.searchParams.set('per_page','20');
    const response=await fetch(url, {headers:{Authorization:'Bearer '+get('ANNALES_V2_GITHUB_TOKEN'),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(20000)});
    if (!response.ok) return reply({error:'SUIVI_GITHUB_INDISPONIBLE'},502);
    const data=await response.json();
    if (!Array.isArray(data.workflow_runs)) return reply({error:'SUIVI_GITHUB_INVALIDE'},502);
    const runs=data.workflow_runs.filter((r:any)=>r.head_sha===sha&&r.head_branch===BRANCH&&r.event==='push');
    if (runs.length===0) return reply({status:'waiting',run_id:null});
    if (runs.length!==1) return reply({error:'PLUSIEURS_EXECUTIONS_A_VERIFIER'},409);
    const run=runs[0];
    if (!Number.isSafeInteger(run.id)||run.id<=0) return reply({error:'SUIVI_GITHUB_INVALIDE'},502);
    if (run.status!=='completed') return reply({status:'running',run_id:run.id});
    if (run.conclusion==='success') return reply({status:'completed',run_id:run.id});
    return reply({status:'failed',run_id:run.id});
  } catch (e) {
    console.error('quiz publish status error',e instanceof Error?e.name:'unknown');
    return reply({error:'SUIVI_INDISPONIBLE'},503);
  }
}
Deno.serve(handle);
