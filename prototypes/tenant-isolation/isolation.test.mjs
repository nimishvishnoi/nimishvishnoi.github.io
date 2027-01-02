import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { URL } from 'node:url';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocFromServer,
  getDocsFromServer,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import {
  saveDraft,
  previewDraft,
  publishDraft,
  readPublished,
  unpublishDraft,
} from './workspace.mjs';

const projectId = 'demo-portfolio-isolation';
// Never run against any real project or a remote emulator.
if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8089') {
  throw new Error('Run npm test to start the local demo emulator.');
}
const loadRules = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
let env;
let alice;
let bob;
let guest;
const draft = (db, owner) => doc(db, 'workspaces', owner, 'drafts', 'profile');
const snapshot = (db, owner) => doc(db, 'publishedProfiles', owner);
const publicFields = (owner) => ({
  ownerUid: owner,
  name: `Synthetic ${owner}`,
  headline: 'Engineer',
  summary: 'Public example',
});
const draftData = (owner) => ({
  ...publicFields(owner),
  privateNotes: 'Synthetic private notes',
  revision: 1,
  updatedAt: serverTimestamp(),
});
const publicData = (owner) => ({
  ...publicFields(owner),
  revision: 1,
  publishedAt: serverTimestamp(),
});
const createDrafts = () =>
  Promise.all([
    assertSucceeds(setDoc(draft(alice, 'alice'), draftData('alice'))),
    assertSucceeds(setDoc(draft(bob, 'bob'), draftData('bob'))),
  ]);

async function initialize(rules) {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { host: '127.0.0.1', port: 8089, rules },
  });
  alice = env.authenticatedContext('alice').firestore();
  bob = env.authenticatedContext('bob').firestore();
  guest = env.unauthenticatedContext().firestore();
}

describe(
  'existing single-owner rules (regression, no production data)',
  { concurrency: false },
  () => {
    before(async () => {
      await initialize(loadRules('../../firestore.rules'));
      await env.clearFirestore();
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        await setDoc(doc(db, 'admins', 'alice'), { isAdmin: true });
        await setDoc(doc(db, 'portfolio', 'about'), { name: 'Synthetic profile' });
        await setDoc(doc(db, 'skills', 'one'), { id: 'one', name: 'Synthetic skill' });
      });
    });
    after(async () => {
      await env.clearFirestore();
      await env.cleanup();
    });
    test('public visitor fetches the existing About document, while only admin writes it', async () => {
      assert.equal(
        (await assertSucceeds(getDocFromServer(doc(guest, 'portfolio', 'about')))).data().name,
        'Synthetic profile'
      );
      await assertFails(updateDoc(doc(bob, 'portfolio', 'about'), { name: 'Forged' }));
      await assertSucceeds(updateDoc(doc(alice, 'portfolio', 'about'), { name: 'Edited' }));
      await assertFails(setDoc(doc(bob, 'admins', 'bob'), { isAdmin: true }));
    });
    test('current Skills collection supports the visitor ordering used by content.ts', async () => {
      const results = await assertSucceeds(
        getDocsFromServer(query(collection(guest, 'skills'), orderBy('id')))
      );
      assert.equal(results.docs[0].data().name, 'Synthetic skill');
      await assertFails(getDocFromServer(doc(guest, 'admins', 'alice')));
    });
    test('current rules do not allow tenant drafts or snapshots, even for a site admin', async () => {
      await assertFails(setDoc(draft(alice, 'alice'), draftData('alice')));
      await assertFails(setDoc(snapshot(alice, 'alice'), publicData('alice')));
    });
  }
);

describe('isolated tenant prototype', { concurrency: false }, () => {
  before(async () => initialize(loadRules('./firestore.prototype.rules')));
  beforeEach(async () => env.clearFirestore());
  after(async () => {
    await env.clearFirestore();
    await env.cleanup();
  });
  test('two owners can create, read and update their own drafts', async () => {
    await createDrafts();
    assert.equal(
      (await assertSucceeds(getDocFromServer(draft(alice, 'alice')))).data().privateNotes,
      'Synthetic private notes'
    );
    await assertSucceeds(
      updateDoc(draft(bob, 'bob'), {
        summary: 'Bob only',
        revision: 2,
        updatedAt: serverTimestamp(),
      })
    );
    assert.equal(
      (await assertSucceeds(getDocFromServer(draft(bob, 'bob')))).data().summary,
      'Bob only'
    );
  });
  test('guest and other owner cannot read, query, create, update or delete private drafts', async () => {
    await createDrafts();
    await assertFails(getDocFromServer(draft(guest, 'alice')));
    await assertFails(getDocFromServer(draft(bob, 'alice')));
    await assertFails(getDocsFromServer(collection(guest, 'workspaces', 'alice', 'drafts')));
    await assertFails(getDocsFromServer(collection(bob, 'workspaces', 'alice', 'drafts')));
    await assertFails(setDoc(draft(bob, 'carol'), draftData('carol')));
    await assertFails(setDoc(draft(guest, 'carol'), draftData('carol')));
    await assertFails(
      updateDoc(draft(bob, 'alice'), { headline: 'Forged', updatedAt: serverTimestamp() })
    );
    await assertFails(deleteDoc(draft(bob, 'alice')));
  });
  test('ownership, types, required fields, timestamps, roles and size limits hold on create and update', async () => {
    await assertFails(setDoc(draft(alice, 'alice'), draftData('bob')));
    await assertFails(setDoc(draft(alice, 'alice'), { ...draftData('alice'), role: 'admin' }));
    await assertFails(setDoc(draft(alice, 'alice'), { ...draftData('alice'), name: 42 }));
    await assertFails(
      setDoc(draft(alice, 'alice'), { ...draftData('alice'), privateNotes: 'x'.repeat(3001) })
    );
    await createDrafts();
    await assertFails(
      updateDoc(draft(alice, 'alice'), { ownerUid: 'bob', updatedAt: serverTimestamp() })
    );
    await assertFails(
      updateDoc(draft(alice, 'alice'), {
        privateNotes: deleteField(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(draft(alice, 'alice'), { summary: 'x'.repeat(3001), updatedAt: serverTimestamp() })
    );
    await assertFails(updateDoc(draft(alice, 'alice'), { headline: 'Edited', updatedAt: 'fake' }));
    await assertFails(
      updateDoc(draft(alice, 'alice'), { isAdmin: true, updatedAt: serverTimestamp() })
    );
    await assertFails(setDoc(doc(alice, 'admins', 'alice'), { isAdmin: true }));
  });
  test('explicit publish projects only approved fields; editing draft does not publish', async () => {
    await createDrafts();
    assert.equal(
      (await assertSucceeds(getDocFromServer(snapshot(guest, 'alice')))).exists(),
      false
    );
    await assertSucceeds(setDoc(snapshot(alice, 'alice'), publicData('alice')));
    const visible = (await assertSucceeds(getDocFromServer(snapshot(guest, 'alice')))).data();
    assert.deepEqual(Object.keys(visible).sort(), [
      'headline',
      'name',
      'ownerUid',
      'publishedAt',
      'revision',
      'summary',
    ]);
    assert.equal(visible.summary, 'Public example');
    await assertFails(getDocsFromServer(collection(guest, 'publishedProfiles')));
    await assertSucceeds(
      updateDoc(draft(alice, 'alice'), {
        summary: 'Draft revision',
        revision: 2,
        updatedAt: serverTimestamp(),
      })
    );
    assert.equal(
      (await assertSucceeds(getDocFromServer(snapshot(guest, 'alice')))).data().summary,
      'Public example'
    );
    await assertSucceeds(
      setDoc(snapshot(alice, 'alice'), {
        ...publicData('alice'),
        revision: 2,
        summary: 'Draft revision',
      })
    );
    assert.equal(
      (await assertSucceeds(getDocFromServer(snapshot(guest, 'alice')))).data().summary,
      'Draft revision'
    );
  });
  test('cannot publish without a draft, forge another owner, or leak extra private fields', async () => {
    await assertFails(setDoc(snapshot(alice, 'alice'), publicData('alice')));
    await createDrafts();
    await assertFails(setDoc(snapshot(bob, 'alice'), publicData('alice')));
    await assertFails(setDoc(snapshot(guest, 'alice'), publicData('alice')));
    await assertFails(
      setDoc(snapshot(alice, 'alice'), { ...publicData('alice'), privateNotes: 'Leaked' })
    );
    await assertFails(
      setDoc(snapshot(alice, 'alice'), { ...publicData('alice'), summary: 'Not approved in draft' })
    );
    await assertSucceeds(setDoc(snapshot(alice, 'alice'), publicData('alice')));
    await assertFails(
      updateDoc(snapshot(alice, 'alice'), {
        email: 'synthetic@example.invalid',
        publishedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(snapshot(bob, 'alice'), { headline: 'Forged', publishedAt: serverTimestamp() })
    );
  });
  test('workspace flow onboards, previews, publishes and unpublishes independent owners', async () => {
    const input = {
      name: 'Synthetic Alice',
      headline: 'Engineer',
      summary: 'Public example',
      privateNotes: 'Private notes',
    };
    await saveDraft(alice, 'alice', 0, input);
    await saveDraft(bob, 'bob', 0, { ...input, name: 'Synthetic Bob' });
    await assert.rejects(previewDraft(bob, 'alice'));
    assert.equal(await readPublished(guest, 'alice'), null);
    const approved = await previewDraft(alice, 'alice');
    assert.equal(Object.hasOwn(approved, 'privateNotes'), false);
    await publishDraft(alice, 'alice', approved);
    assert.deepEqual(await readPublished(guest, 'alice'), approved);
    await saveDraft(alice, 'alice', 1, { ...input, privateNotes: 'Changed notes' });
    await assert.rejects(saveDraft(alice, 'alice', 1, input), /Stale draft revision/);
    await assert.rejects(publishDraft(alice, 'alice', approved), /Review the current draft/);
    await assertFails(
      setDoc(snapshot(alice, 'alice'), { ...approved, publishedAt: serverTimestamp() })
    );
    const updated = await previewDraft(alice, 'alice');
    await publishDraft(alice, 'alice', updated);
    await publishDraft(bob, 'bob', await previewDraft(bob, 'bob'));
    await assert.rejects(unpublishDraft(alice, 'alice', 1), /Public revision changed/);
    await assert.rejects(unpublishDraft(bob, 'alice', 2));
    await unpublishDraft(alice, 'alice', 2);
    assert.equal(await readPublished(guest, 'alice'), null);
    assert.equal((await readPublished(guest, 'bob')).name, 'Synthetic Bob');
    assert.deepEqual(await previewDraft(alice, 'alice'), updated);
  });
  test('unpublish is owner-only and leaves the other owner independent; no orphan snapshots', async () => {
    await createDrafts();
    await assertSucceeds(setDoc(snapshot(alice, 'alice'), publicData('alice')));
    await assertSucceeds(setDoc(snapshot(bob, 'bob'), publicData('bob')));
    await assertFails(deleteDoc(snapshot(bob, 'alice')));
    await assertFails(deleteDoc(draft(alice, 'alice')));
    await assertSucceeds(deleteDoc(snapshot(alice, 'alice')));
    assert.equal(
      (await assertSucceeds(getDocFromServer(snapshot(guest, 'alice')))).exists(),
      false
    );
    assert.equal((await assertSucceeds(getDocFromServer(snapshot(guest, 'bob')))).exists(), true);
    assert.equal((await assertSucceeds(getDocFromServer(draft(alice, 'alice')))).exists(), true);
    const batch = writeBatch(bob);
    batch.delete(snapshot(bob, 'bob'));
    batch.delete(draft(bob, 'bob'));
    await assertSucceeds(batch.commit());
    assert.equal((await assertSucceeds(getDocFromServer(snapshot(guest, 'bob')))).exists(), false);
  });
});
