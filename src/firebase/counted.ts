import {
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type FirestoreError,
  type Firestore,
  type FieldValue,
  type Query,
  type QuerySnapshot,
  type UpdateData,
  type WithFieldValue,
} from 'firebase/firestore';
import { readCounter, type ReadCounter } from './readCounter';

/**
 * The only place the app talks to Firestore to read or write. Every function counts what it costs.
 * A test fails if any other file imports getDoc, getDocs, onSnapshot or updateDoc directly, so a read
 * cannot be added without it showing up in the budget.
 */

export async function countedGetDoc<T extends DocumentData>(ref: DocumentReference<T>, label: string, counter: ReadCounter = readCounter): Promise<DocumentSnapshot<T>> {
  // Counted before the call: a read that fails is still a request.
  counter.record({ kind: 'read', label });
  return getDoc(ref);
}

/** Atomically records a private verdict and its corresponding shared release. */
export async function countedVerdictBatch(db: Firestore, teamId: string, answer: string, timestamp: FieldValue, { label, rulesReads = 0, counter = readCounter }: WriteCost): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'overrideAttempts', teamId), { answer, submittedAt: timestamp });
  batch.update(doc(db, 'journey', 'shared'), { 'ghost.reversed': true, reversedBy: teamId });
  counter.record({ kind: 'write', label, count: 2 });
  if (rulesReads > 0) counter.record({ kind: 'rules-read', label, count: rulesReads });
  await batch.commit();
}

export async function countedGetDocs<T extends DocumentData>(query: Query<T>, label: string, counter: ReadCounter = readCounter): Promise<QuerySnapshot<T>> {
  const snapshot = await getDocs(query);
  // A query is billed for every document it returns, and at least one.
  counter.record({ kind: 'read', label, count: Math.max(1, snapshot.size) });
  return snapshot;
}

export interface WriteCost {
  label: string;
  /** Documents the security rules read to check this write (see ruleReadsForSolve). Worst case. */
  rulesReads?: number;
  counter?: ReadCounter;
}

export async function countedUpdateDoc<T extends DocumentData>(ref: DocumentReference<T>, data: UpdateData<T>, { label, rulesReads = 0, counter = readCounter }: WriteCost): Promise<void> {
  counter.record({ kind: 'write', label });
  if (rulesReads > 0) counter.record({ kind: 'rules-read', label, count: rulesReads });
  return updateDoc(ref, data);
}

/**
 * A create-only write (`setDoc` without `merge`): the security rules treat this as `create`, which
 * fails if the document already exists. Used for `finale/winner`, where the first write wins a race.
 */
export async function countedCreateDoc<T extends DocumentData>(ref: DocumentReference<T>, data: WithFieldValue<T>, { label, rulesReads = 0, counter = readCounter }: WriteCost): Promise<void> {
  counter.record({ kind: 'write', label });
  if (rulesReads > 0) counter.record({ kind: 'rules-read', label, count: rulesReads });
  return setDoc(ref, data);
}

/**
 * A live listener. Each document delivered by the server counts as a read, including the first.
 * Updates the browser made itself, and cached copies, are not billed and are not counted.
 */
export function countedOnSnapshot<T extends DocumentData>(
  ref: DocumentReference<T>,
  label: string,
  onNext: (snapshot: DocumentSnapshot<T>) => void,
  onError?: (error: FirestoreError) => void,
  counter: ReadCounter = readCounter,
): () => void {
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) counter.record({ kind: 'listen-event', label });
      onNext(snapshot);
    },
    onError,
  );
}
