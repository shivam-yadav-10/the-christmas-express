// @vitest-environment node
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findDirectDatabaseCalls, scan } from '../scripts/read-discipline.mjs';

describe('the check for direct database calls', () => {
  it('catches reads and writes imported straight from Firestore', () => {
    const source = `import { doc, getDoc, updateDoc as save, arrayUnion } from 'firebase/firestore';`;
    expect(findDirectDatabaseCalls(source)).toEqual(['getDoc', 'updateDoc']);
  });

  it('catches a multi-line import and the other ways to read', () => {
    const source = `import {\n  collection,\n  getDocs,\n  onSnapshot,\n  runTransaction,\n  writeBatch,\n} from "firebase/firestore";`;
    expect(findDirectDatabaseCalls(source)).toEqual(['getDocs', 'onSnapshot', 'runTransaction', 'writeBatch']);
  });

  it('catches the lite build, a whole-module import and a dynamic import', () => {
    expect(findDirectDatabaseCalls(`import { getDoc } from 'firebase/firestore/lite';`)).toEqual(['getDoc']);
    expect(findDirectDatabaseCalls(`import * as fs from 'firebase/firestore';`)).toEqual(['* (the whole module)']);
    expect(findDirectDatabaseCalls(`const fs = await import('firebase/firestore');`)).toEqual(['import("firebase/firestore")']);
  });

  it('allows building references, field values and types', () => {
    const source = `import { doc, collection, query, where, arrayUnion, serverTimestamp, Timestamp, getFirestore, type DocumentData } from 'firebase/firestore';\nimport type { getDoc } from 'firebase/firestore';`;
    expect(findDirectDatabaseCalls(source)).toEqual([]);
  });

  it('finds nothing in the app: every read and write goes through the counted wrappers', () => {
    expect(scan(resolve(process.cwd(), 'src'))).toEqual([]);
  });

  it('would catch a new file that reads directly, and allows the wrappers themselves', () => {
    // The wrappers file is the one place allowed to import them.
    const wrappers = findDirectDatabaseCalls(`import { getDoc, getDocs, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';`);
    expect(wrappers).toHaveLength(5);
    expect(scan(resolve(process.cwd(), 'src'), [])).toEqual([
      { file: 'src/firebase/counted.ts', names: ['getDoc', 'getDocs', 'onSnapshot', 'setDoc', 'updateDoc', 'writeBatch'] },
    ]);
  });
});
