#!/usr/bin/env node
/**
 * Audits 100% offline glossary coverage across all quiz sentences in src/quiz/bank/index.js.
 * Exits with code 1 if any non-stop content word is missing from src/quiz/glossary.js.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : null;
}

async function main() {
  const bankPath = path.resolve(getArg('--bank') || 'src/quiz/bank/index.js');
  const glossaryPath = path.resolve(getArg('--glossary') || 'src/quiz/glossary.js');
  const outMissing = getArg('--out-missing');

  const { QUIZ_WORDS } = await import(pathToFileURL(bankPath).href);
  const { GLOSSARY, STOP_WORDS, lookupWord } = await import(pathToFileURL(glossaryPath).href);

  const missingMap = new Map();
  let checked = 0;

  for (const w of QUIZ_WORDS) {
    for (const type of ['blank', 'synonym', 'antonym']) {
      const q = w[type];
      if (!q) continue;
      const clean = String(q.sentence || '').replace(/___/g, ' ');
      for (const m of clean.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) {
        const tok = m[0].toLowerCase();
        if (STOP_WORDS.has(tok) || tok.length < 2) continue;
        checked += 1;
        if (!lookupWord(tok)) {
          if (!missingMap.has(tok)) missingMap.set(tok, []);
          missingMap.get(tok).push(`${w.id}:${type}`);
        }
      }
    }
  }

  const missingList = [...missingMap.keys()].sort();
  console.log(
    `Glossary entries: ${Object.keys(GLOSSARY).length} | Content tokens checked: ${checked} | Missed: ${missingList.length}`
  );

  if (missingList.length > 0) {
    console.log('Missing tokens:', missingList.join(', '));
    if (outMissing) {
      const outPath = path.resolve(outMissing);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(missingList, null, 2) + '\n', 'utf8');
      console.log(`Wrote missing tokens list -> ${outPath}`);
    }
    process.exit(1);
  }
}

if (path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
