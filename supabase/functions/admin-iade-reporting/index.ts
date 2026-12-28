// Données minimisées, uniquement pour les administrateurs explicitement autorisés.
// Génération PDF/ZIP côté navigateur ; aucune réponse ni PDF n'est stocké ici.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store, private',
  'Vary': 'Origin',
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
})
class AppError extends Error {
  constructor(public status: number, public code: string) { super(code) }
}
function env(name: string): string {
  const value = Deno.env.get(name)?.trim()
  if (!value) throw new AppError(503, 'CONFIGURATION_INDISPONIBLE')
  return value
}
async function requireAdmin(req: Request): Promise<void> {
  const authorization = req.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) throw new AppError(401, 'AUTHENTIFICATION_REQUISE')
  const ids = env('ANNALES_V2_ADMIN_USER_IDS').split(',').map(x => x.trim()).filter(Boolean)
  const response = await fetch(env('SUPABASE_URL') + '/auth/v1/user', {
    headers: { apikey: env('SUPABASE_ANON_KEY'), authorization }, signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new AppError(401, 'SESSION_INVALIDE')
  const user = await response.json()
  if (!user?.id || !ids.includes(user.id)) throw new AppError(403, 'ACCES_ADMIN_REFUSE')
}
async function rpc(name: string, args: Record<string, unknown>): Promise<unknown> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const response = await fetch(env('SUPABASE_URL') + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) {
    if (response.status === 400) throw new AppError(400, 'DONNEES_RAPPORT_INVALIDES')
    throw new AppError(503, 'DONNEES_INDISPONIBLES')
  }
  return await response.json()
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  try {
    if (req.method !== 'POST') throw new AppError(405, 'METHODE_NON_AUTORISEE')
    await requireAdmin(req)
    const raw = await req.text()
    if (raw.length > 4096) throw new AppError(413, 'REQUETE_TROP_VOLUMINEUSE')
    let body: any
    try { body = JSON.parse(raw) } catch { throw new AppError(400, 'REQUETE_INVALIDE') }
    if (body?.action === 'students') return json({ students: await rpc('iade_reporting_students', {}) })
    if (body?.action !== 'report' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.student_id || '') || !/^\d{4}-\d{2}$/.test(body.month || '')) {
      throw new AppError(400, 'REQUETE_INVALIDE')
    }
    return json({ report: await rpc('iade_reporting_month', { p_student_id: body.student_id, p_month: body.month + '-01' }) })
  } catch (e) {
    const error = e instanceof AppError ? e : new AppError(503, 'SERVICE_INDISPONIBLE')
    return json({ error: error.code }, error.status)
  }
})
