// Local emulator-only workspace flow. Never imported by the production site.
import process from 'node:process';
import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';

function assertDemo(db) {
  if (
    db.app.options.projectId !== 'demo-portfolio-isolation' ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8089'
  ) {
    throw new Error('Workspace flow requires the local synthetic demo emulator.');
  }
}

function draftRef(db, owner) {
  assertDemo(db);
  return doc(db, 'workspaces', owner, 'drafts', 'profile');
}

function snapshotRef(db, owner) {
  assertDemo(db);
  return doc(db, 'publishedProfiles', owner);
}

function projection(draft) {
  return {
    ownerUid: draft.ownerUid,
    name: draft.name,
    headline: draft.headline,
    summary: draft.summary,
    revision: draft.revision,
  };
}

export async function saveDraft(db, owner, expectedRevision, input) {
  const ref = draftRef(db, owner);
  return runTransaction(db, async (transaction) => {
    const current = await transaction.get(ref);
    const revision = current.exists() ? current.data().revision : 0;
    if (revision !== expectedRevision) throw new Error('Stale draft revision');
    const draft = {
      ownerUid: owner,
      name: input.name,
      headline: input.headline,
      summary: input.summary,
      privateNotes: input.privateNotes,
      revision: revision + 1,
      updatedAt: serverTimestamp(),
    };
    transaction.set(ref, draft);
    return projection(draft);
  });
}

export async function previewDraft(db, owner) {
  const result = await getDocFromServer(draftRef(db, owner));
  if (!result.exists()) throw new Error('No draft to review');
  return projection(result.data());
}

// The caller must show preview to the owner and obtain explicit confirmation.
// A transaction prevents an intervening edit from publishing an unreviewed revision.
export async function publishDraft(db, owner, approvedPreview) {
  const ref = draftRef(db, owner);
  const publicRef = snapshotRef(db, owner);
  return runTransaction(db, async (transaction) => {
    const current = await transaction.get(ref);
    if (!current.exists()) throw new Error('No draft to publish');
    const next = projection(current.data());
    if (!approvedPreview || Object.keys(next).some((key) => next[key] !== approvedPreview[key])) {
      throw new Error('Review the current draft before publishing');
    }
    transaction.set(publicRef, { ...next, publishedAt: serverTimestamp() });
    return next;
  });
}

export async function readPublished(db, owner) {
  const result = await getDocFromServer(snapshotRef(db, owner));
  return result.exists() ? projection(result.data()) : null;
}

export async function unpublishDraft(db, owner, expectedPublishedRevision) {
  const ref = snapshotRef(db, owner);
  return runTransaction(db, async (transaction) => {
    const current = await transaction.get(ref);
    if (!current.exists()) return;
    if (current.data().revision !== expectedPublishedRevision) {
      throw new Error('Public revision changed; review before unpublishing');
    }
    transaction.delete(ref);
  });
}
