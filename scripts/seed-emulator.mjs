#!/usr/bin/env node
/**
 * Development only. Fills the LOCAL emulator (never a real project) with four demo teams so you can
 * try the whole login and progress flow. Start the emulators first with `npm run emulators`.
 */
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, setDoc, Timestamp } from 'firebase/firestore';
import { buildDemoDocuments, buildPreviousDemoCleanupPaths, DEMO_HELP } from './lib/demo-data.mjs';
import { generateTicketCodes, writeTicketManifest } from './lib/ticket-manifest.mjs';

const PROJECT = 'demo-christmas-express';

// Ports from firebase.json. This script only ever talks to the local emulator.
const env = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
});

const ticketCodes = generateTicketCodes();
const manifestIndex = process.argv.indexOf('--manifest');
const manifestPath = writeTicketManifest(manifestIndex < 0 ? undefined : process.argv[manifestIndex + 1], ticketCodes);
const documents = await buildDemoDocuments({ timestamp: (millis) => Timestamp.fromMillis(millis), ticketCodes });
const cleanupPaths = await buildPreviousDemoCleanupPaths();
await env.withSecurityRulesDisabled(async (context) => {
  const db = context.firestore();
  for (const path of cleanupPaths) await deleteDoc(doc(db, path));
  for (const { path, data } of documents) await setDoc(doc(db, path), data);
});
await env.cleanup();

console.log(`Replaced previous demo teams and seeded four new teams in the local emulator (project ${PROJECT}, ${documents.length} documents).\n`);
console.log(`Private ticket manifest created: ${manifestPath}`);
console.log(DEMO_HELP);
