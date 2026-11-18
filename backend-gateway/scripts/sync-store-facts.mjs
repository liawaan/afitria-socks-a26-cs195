/**
 * Copy the single source of truth for store numbers into the gateway.
 * design/data/store-facts.json is written by design/tools/store_facts.py; the gateway only reads.
 * tests/stats.test.ts fails if the two copies ever differ.
 */
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)); // .../backend-gateway/scripts
const source = path.resolve(here, '../../design/data/store-facts.json');
const destination = path.resolve(here, '../src/data/store-facts.json');

copyFileSync(source, destination);
console.log('store-facts.json disalin dari design/data/');
