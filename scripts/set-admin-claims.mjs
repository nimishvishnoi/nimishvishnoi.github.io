import { env } from 'node:process';

const project = env.FIREBASE_PROJECT_ID?.trim();
const token = env.FIREBASE_ACCESS_TOKEN?.trim();
const uids = [
  ...new Set(
    (env.FIREBASE_ADMIN_UIDS ?? '')
      .split(',')
      .map((uid) => uid.trim())
      .filter(Boolean)
  ),
];
if (!project || !token || !uids.length)
  throw new Error('Missing Firebase project, access token or admin UID allowlist.');

async function accounts(method, body) {
  const response = await globalThis.fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(project)}/accounts:${method}`,
    {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  if (!response.ok) throw new Error(`Firebase accounts ${method} failed (HTTP ${response.status})`);
  return response.json();
}

for (const uid of uids) {
  const { users } = await accounts('lookup', { localId: [uid] });
  const user = users?.find((entry) => entry.localId === uid);
  if (!user) throw new Error('Configured Firebase admin account not found');
  const claims = JSON.parse(user.customAttributes || '{}');
  if (!claims || typeof claims !== 'object' || Array.isArray(claims))
    throw new Error('Invalid custom claims');
  if (claims.admin === true) continue;
  await accounts('update', {
    localId: uid,
    customAttributes: JSON.stringify({ ...claims, admin: true }),
  });
}
console.log(`Verified admin access for ${uids.length} configured account(s).`);
