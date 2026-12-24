import { env } from 'node:process';
import { URL } from 'node:url';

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

async function listAccounts() {
  const users = [];
  let nextPageToken;

  do {
    const url = new URL(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(project)}/accounts:batchGet`
    );
    url.searchParams.set('maxResults', '1000');
    if (nextPageToken) url.searchParams.set('nextPageToken', nextPageToken);

    const response = await globalThis.fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error',
    });
    if (!response.ok) throw new Error(`Firebase account list failed (HTTP ${response.status})`);
    const page = await response.json();
    users.push(...(page.users ?? []));
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);

  return users;
}

const users = await listAccounts();
const usersById = new Map(users.map((user) => [user.localId, user]));
for (const uid of uids) {
  if (!usersById.has(uid)) throw new Error('Configured Firebase admin account not found');
}

let granted = 0;
let revoked = 0;
for (const user of users) {
  const shouldBeAdmin = uids.includes(user.localId);
  const claims = JSON.parse(user.customAttributes || '{}');
  if (!claims || typeof claims !== 'object' || Array.isArray(claims))
    throw new Error('Invalid custom claims');
  if ((claims.admin === true) === shouldBeAdmin) continue;

  const nextClaims = { ...claims };
  if (shouldBeAdmin) {
    nextClaims.admin = true;
    granted += 1;
  } else {
    delete nextClaims.admin;
    revoked += 1;
  }
  await accounts('update', {
    localId: user.localId,
    customAttributes: JSON.stringify(nextClaims),
  });
}
console.log(
  `Reconciled Firebase admin claims for ${users.length} account(s): ${granted} granted, ${revoked} revoked.`
);
