import { AppError, env } from './shared.ts';

const REPO = 'khypnos/publi_khypnos';
const BRANCH = 'pipeline/annales';
const MARKER_PATH = 'ci/annales-admin-v2/publish-quiz-request.json';

function need(v: any, code: string, status = 422): asserts v {
  if (!v) throw new AppError(status, code);
}

function b64(s: string) {
  let raw = '';
  for (const b of new TextEncoder().encode(s)) raw += String.fromCharCode(b);
  return btoa(raw);
}

export async function publishQuiz(
  body: any,
  user: any,
  deps: {
    job: (id: any) => Promise<any>;
    recordProvenance: (j: any, ctx: any) => Promise<any>;
    checkedArchive: (j: any) => Promise<Uint8Array>;
    gh: (path: string, method?: string, body?: any) => Promise<any>;
    db: (path: string, method?: string, body?: any) => Promise<any>;
    request: (url: string, init: RequestInit, code: string) => Promise<Response>;
  },
) {
  const j = await deps.job(body.id);
  await deps.recordProvenance(j, { gh: deps.gh, db: deps.db });
  need(
    ['awaiting_review', 'partially_published', 'published', 'published_cache_pending', 'publication_attention'].includes(j.status) &&
      Boolean(j.manifest),
    'PUBLICATION_QUIZ_NON_AUTORISEE_DANS_CET_ETAT',
    409,
  );

  const keys = body.keys;
  need(Array.isArray(keys) && keys.length >= 1 && new Set(keys).size === keys.length, 'SELECTION_QUIZ_INVALIDE');

  const items = keys.map((k: string) => {
    const x = j.manifest.items.find((i: any) => i.key === k && i.status === 'generated');
    need(x, 'EPREUVE_QUIZ_NON_GENEREE');
    return x;
  });

  await deps.checkedArchive(j);

  const raw = await deps.request(
    'https://api.github.com/repos/' + REPO + '/contents/' + MARKER_PATH + '?ref=' + encodeURIComponent(BRANCH),
    {
      headers: {
        Authorization: 'Bearer ' + env('ANNALES_V2_GITHUB_TOKEN'),
        Accept: 'application/vnd.github+json',
      },
    },
    'GITHUB',
  );
  let sha: string | undefined;
  if (raw.ok) sha = (await raw.json()).sha;
  else need(raw.status === 404, 'LECTURE_DECLENCHEUR_REFUSEE', 502);

  const quizPublicationId = crypto.randomUUID();
  const payload = {
    schema: 1,
    action: 'publish-quiz',
    job_id: j.id,
    quiz_publication_id: quizPublicationId,
    selection: items.map((x: any) => ({ year: x.year, track: x.track })),
    source_run_id: j.generation_run_id,
    source_attempt: j.generation_attempt,
    source_commit: j.generation_sha,
    artifact_id: j.artifact_id,
    artifact_sha256: j.artifact_sha256,
    requested_by: user.id,
    requested_at: new Date().toISOString(),
  };

  const res = await deps.gh('contents/' + MARKER_PATH, 'PUT', {
    branch: BRANCH,
    message: 'Annales V2 publish-quiz ' + j.id + ' ' + quizPublicationId,
    content: b64(JSON.stringify(payload)),
    ...(sha ? { sha } : {}),
  });

  return {
    ok: true,
    job_id: j.id,
    quiz_publication_id: quizPublicationId,
    commit_sha: res.commit.sha,
  };
}