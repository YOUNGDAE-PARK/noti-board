#!/usr/bin/env node
/**
 * Full-bank v2 validator for Word Master quiz sets.
 * Checks schema, sentence/word caps, A1-F2 syntax coverage, 4-option integrity,
 * cross-bank sentence & 6-gram uniqueness, and Grade-3 banned jargon ceiling.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VALID_SYNTAX = new Set([
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2',
  'E1', 'E2', 'E3',
  'F1', 'F2',
]);
const VALID_DISTRACTORS = new Set([
  'antonym', 'confusable', 'pos-trap', 'context-mismatch', 'near-synonym', 'syntax-trap',
]);
const VALID_CLUES = new Set([
  'cause-effect', 'contrast', 'example', 'restatement', 'collocation', 'etymology',
]);
const WORD_BOUNDS = {
  easy: [12, 25],
  medium: [22, 40],
  hard: [36, 55],
};
const ALLOWED_EASY_SYNTAX = new Set(['B1', 'D2', 'E2', 'F2']);

const BANNED_JARGON = new Set([
  'amygdala', 'arborists', 'calipers', 'horologist', 'phoneticians', 'polyps', 'subglacial',
  'moraines', 'kiln', 'mahler', 'nebula', 'barometers', 'aphids', 'bookmobile', 'breakwater',
  'desalination', 'cellists', 'flutist', 'goblet', 'incisions', 'permafrost', 'shoals',
  'sourdough', 'squall', 'stoneware', 'switchbacks', 'synapses', 'envoys', 'ratification',
  'overtones', 'hatchlings', 'seawalls', 'pastureland', 'soundboard', 'spruce', 'chisel',
  'chandelier', 'hemp', 'cider', 'croissants', 'flaky', 'aeration', 'barges', 'deckhands',
  'decoy', 'glaze', 'glazes', 'gowns', 'headwinds', 'hulls', 'larvae', 'loaves', 'magnifiers',
  'meltwater', 'microgrids', 'mooring', 'mortar', 'motifs', 'nooks', 'notch', 'paramedics',
  'partitions', 'poaching', 'porous', 'quartet', 'runoff', 'soot', 'sparingly', 'sprawling',
  'stormwater', 'thaw', 'topsoil', 'turquoise', 'warped', 'wield',
]);

const ABBREV_REGEX = /\b(?:Dr|Mr|Mrs|Ms|Prof|U\.S|U\.K|e\.g|i\.e|etc)\./i;
const SPOILER_PREFIXES = ['inter', 'under', 'over', 'dis', 'mis', 'pre', 'un', 're'];

function blankSpoilerTerms(word) {
  const base = String(word || '').trim().toLowerCase();
  const terms = new Set([base, `${base}s`, `${base}es`, `${base}ed`, `${base}ing`]);
  if (base.endsWith('e') && base.length > 2) {
    terms.add(`${base}d`);
    terms.add(`${base.slice(0, -1)}ing`);
  }
  if (base.endsWith('y') && base.length > 2) {
    terms.add(`${base.slice(0, -1)}ies`);
    terms.add(`${base.slice(0, -1)}ied`);
  }
  for (const pre of SPOILER_PREFIXES) {
    if (base.startsWith(pre) && base.length - pre.length >= 6) {
      terms.add(base.slice(pre.length));
    }
  }
  return terms;
}

function splitSentences(text) {
  return text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
}

function countWords(sentence, answer) {
  return sentence
    .replace('___', answer)
    .replace(/\{\{|\}\}/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function normalizeSentence(sentence, answer) {
  return sentence
    .replace('___', answer)
    .replace(/\{\{|\}\}/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ngrams(tokens, n) {
  const out = [];
  for (let i = 0; i <= tokens.length - n; i += 1) {
    out.push(tokens.slice(i, i + n).join(' '));
  }
  return out;
}

export async function validateWords(words, expectedWords = null, quizSets = null) {
  const errors = [];
  const warnings = [];
  const exactSentences = new Map();
  const sixGrams = new Map();
  const fourPrefixes = new Map();

  const stats = {
    words: words.length,
    questions: 0,
    byType: { blank: 0, synonym: 0, antonym: 0 },
    byDifficulty: { easy: 0, medium: 0, hard: 0 },
    bySetCounts: {},
    phraseSynonymsBySet: {},
    syntaxCoverage: Object.fromEntries([...VALID_SYNTAX].map((c) => [c, 0])),
    bySetSyntaxCat: {},
  };

  const wordIds = new Set();

  if (expectedWords) {
    const map = new Map(words.map((w) => [w.word, w]));
    for (const exp of expectedWords) {
      const got = map.get(exp.word);
      if (!got) {
        errors.push(`Missing expected word: ${exp.word} (${exp.day})`);
        continue;
      }
      if (got.day !== exp.day) errors.push(`${got.id}: day mismatch (${got.day} != ${exp.day})`);
      if (got.meaning !== exp.meaning) {
        errors.push(`${got.id}: meaning mismatch ("${got.meaning}" != "${exp.meaning}")`);
      }
    }
  }

  for (const w of words) {
    if (!w.id || !w.bookId || !w.setId || !w.day || !w.word || !w.meaning || !w.pos) {
      errors.push(`Missing core word fields on ${w.id || w.word}`);
    }
    if (w.word !== String(w.word || '').trim()) {
      errors.push(`${w.id}: untrimmed whitespace in word "${w.word}"`);
    }
    if (wordIds.has(w.id)) errors.push(`Duplicate word id: ${w.id}`);
    wordIds.add(w.id);

    stats.bySetCounts[w.setId] = (stats.bySetCounts[w.setId] || 0) + 1;

    if (!w.blank) errors.push(`${w.id}: missing blank`);
    if (!w.synonym) errors.push(`${w.id}: missing synonym`);

    for (const type of ['blank', 'synonym', 'antonym']) {
      const q = w[type];
      if (!q) continue;
      const qid = `${w.id}:${type}`;
      stats.questions += 1;
      stats.byType[type] += 1;

      if (!['easy', 'medium', 'hard'].includes(q.difficulty)) {
        errors.push(`${qid}: invalid difficulty "${q.difficulty}"`);
        continue;
      }
      stats.byDifficulty[q.difficulty] += 1;
      const expectedGrade = q.difficulty === 'easy' ? 'G1' : q.difficulty === 'medium' ? 'G2' : 'G3';
      if (q.gradeLevel !== expectedGrade) {
        errors.push(`${qid}: gradeLevel=${q.gradeLevel} does not match ${expectedGrade}`);
      }

      if (!VALID_CLUES.has(q.clueType)) {
        errors.push(`${qid}: invalid clueType "${q.clueType}"`);
      }
      if (!['word', 'phrase'].includes(q.targetKind)) {
        errors.push(`${qid}: invalid targetKind "${q.targetKind}"`);
      }
      if (type === 'synonym') {
        stats.phraseSynonymsBySet[w.setId] ||= { total: 0, phrase: 0 };
        stats.phraseSynonymsBySet[w.setId].total += 1;
        if (q.targetKind === 'phrase') stats.phraseSynonymsBySet[w.setId].phrase += 1;
      }

      if (!Number.isInteger(q.sentenceCount) || q.sentenceCount < 1 || q.sentenceCount > 3) {
        errors.push(`${qid}: invalid sentenceCount=${q.sentenceCount}`);
      }
      if (ABBREV_REGEX.test(q.sentence || '')) {
        warnings.push(`${qid}: avoid abbreviations with periods (e.g. Dr./U.S./e.g.)`);
      }
      const sentences = splitSentences(q.sentence || '');
      if (sentences.length !== q.sentenceCount) {
        errors.push(`${qid}: sentenceCount=${q.sentenceCount} but split found ${sentences.length}: "${q.sentence}"`);
      }

      const wc = countWords(q.sentence || '', q.answer || '');
      const [minW, maxW] = WORD_BOUNDS[q.difficulty];
      if (wc < minW || wc > maxW) {
        errors.push(`${qid}: wordCount=${wc} outside [${minW}, ${maxW}] for ${q.difficulty}`);
      }

      for (const m of (q.sentence || '').matchAll(/[A-Za-z]+/g)) {
        if (BANNED_JARGON.has(m[0].toLowerCase())) {
          errors.push(`${qid}: banned over-Grade-3 jargon "${m[0]}"`);
        }
      }

      if (type === 'blank') {
        const blanks = (q.sentence.match(/___/g) || []).length;
        if (blanks !== 1) errors.push(`${qid}: blank count=${blanks} (expected 1)`);
        if (q.answer !== w.word) errors.push(`${qid}: blank answer "${q.answer}" !== word "${w.word}"`);
        const spoilerTerms = blankSpoilerTerms(w.word);
        for (const m of (q.sentence || '').replace(/___/g, ' ').matchAll(/[A-Za-z]+/g)) {
          const tok = m[0].toLowerCase();
          if (spoilerTerms.has(tok)) {
            errors.push(`${qid}: blank sentence leaks target/stem spoiler "${m[0]}" for "${w.word}"`);
          }
        }
      } else {
        const targets = (q.sentence.match(/\{\{.+?\}\}/g) || []).length;
        if (targets !== 1) errors.push(`${qid}: {{target}} count=${targets} (expected 1)`);
      }

      if (!Array.isArray(q.syntaxCodes) || q.syntaxCodes.length > 2) {
        errors.push(`${qid}: syntaxCodes must be array of 0..2`);
      } else {
        if (q.difficulty === 'easy') {
          if (q.syntaxCodes.length > 1) errors.push(`${qid}: easy must have 0-1 syntaxCodes`);
          for (const sc of q.syntaxCodes) {
            if (!ALLOWED_EASY_SYNTAX.has(sc)) {
              errors.push(`${qid}: syntaxCode ${sc} not allowed for easy`);
            }
          }
        }
        if (q.difficulty === 'medium' && q.syntaxCodes.length !== 1) {
          errors.push(`${qid}: medium must have exactly 1 syntaxCode`);
        }
        if (q.difficulty === 'hard' && (q.syntaxCodes.length < 1 || q.syntaxCodes.length > 2)) {
          errors.push(`${qid}: hard must have 1-2 syntaxCodes`);
        }
        if (q.syntaxCodes.length > 0 && !q.syntaxNote?.trim()) {
          errors.push(`${qid}: missing syntaxNote`);
        }
        for (const sc of q.syntaxCodes) {
          if (!VALID_SYNTAX.has(sc)) errors.push(`${qid}: invalid syntaxCode "${sc}"`);
          else {
            stats.syntaxCoverage[sc] += 1;
            stats.bySetSyntaxCat[w.setId] ||= new Set();
            stats.bySetSyntaxCat[w.setId].add(sc[0]);
          }
        }
      }

      if (!Array.isArray(q.options) || q.options.length !== 4) {
        errors.push(`${qid}: options must have 4 items`);
      } else {
        const seenTexts = new Set();
        let ansCount = 0;
        let hasNearSyn = false;
        for (const opt of q.options) {
          if (!opt.text || !opt.gloss) errors.push(`${qid}: option missing text/gloss`);
          const lower = opt.text.trim().toLowerCase();
          if (seenTexts.has(lower)) errors.push(`${qid}: duplicate option text "${opt.text}"`);
          seenTexts.add(lower);
          if (opt.text === q.answer) {
            ansCount += 1;
            if (opt.distractorType !== null) errors.push(`${qid}: answer option must have distractorType: null`);
          } else {
            if (!VALID_DISTRACTORS.has(opt.distractorType)) {
              errors.push(`${qid}: invalid distractorType "${opt.distractorType}" on "${opt.text}"`);
            }
            if (opt.distractorType === 'near-synonym') hasNearSyn = true;
          }
        }
        if (ansCount !== 1) errors.push(`${qid}: answer "${q.answer}" matched ${ansCount} options`);
        if (type === 'antonym' && !hasNearSyn) {
          warnings.push(`${qid}: antonym missing a 'near-synonym' distractor`);
        }
      }

      if (!q.translation?.trim() || !q.tip?.trim()) {
        errors.push(`${qid}: missing translation or tip`);
      }

      const norm = normalizeSentence(q.sentence, q.answer);
      if (exactSentences.has(norm)) {
        errors.push(`${qid}: duplicate sentence with ${exactSentences.get(norm)}`);
      } else {
        exactSentences.set(norm, qid);
      }

      const tokens = norm.split(' ').filter(Boolean);
      for (const g of ngrams(tokens, 6)) {
        if (sixGrams.has(g)) {
          const prev = sixGrams.get(g);
          if (prev !== qid) {
            warnings.push(`6-gram overlap "${g}" between ${prev} and ${qid}`);
          }
        } else {
          sixGrams.set(g, qid);
        }
      }

      if (tokens.length >= 4) {
        const prefix = tokens.slice(0, 4).join(' ');
        fourPrefixes.set(prefix, [...(fourPrefixes.get(prefix) || []), qid]);
      }
    }
  }

  for (const [prefix, qids] of fourPrefixes.entries()) {
    if (qids.length > 2) {
      warnings.push(`4-word prefix "${prefix}" repeated ${qids.length} times: ${qids.join(', ')}`);
    }
  }

  for (const [setId, ratio] of Object.entries(stats.phraseSynonymsBySet)) {
    if (ratio.total > 0 && ratio.phrase / ratio.total < 0.35) {
      warnings.push(`${setId}: phrase synonym ratio ${ratio.phrase}/${ratio.total} (< 35%)`);
    }
  }

  for (const [code, count] of Object.entries(stats.syntaxCoverage)) {
    if (count === 0) errors.push(`Syntax code ${code} has 0 coverage across bank`);
  }
  for (const [setId, cats] of Object.entries(stats.bySetSyntaxCat)) {
    if (cats.size < 6) errors.push(`${setId} only covers syntax categories: ${[...cats].sort().join(',')}`);
  }

  if (Array.isArray(quizSets)) {
    const registered = new Set();
    let totalExpectedCount = 0;
    for (const s of quizSets) {
      registered.add(s.id);
      totalExpectedCount += Number(s.wordCount || 0);
      const actualCount = stats.bySetCounts[s.id] || 0;
      if (actualCount !== s.wordCount) {
        errors.push(`QUIZ_SETS[${s.id}]: wordCount=${s.wordCount} != actual ${actualCount}`);
      }
    }
    if (totalExpectedCount !== words.length) {
      errors.push(`QUIZ_SETS total wordCount=${totalExpectedCount} != QUIZ_WORDS.length=${words.length}`);
    }
    for (const setId of Object.keys(stats.bySetCounts)) {
      if (!registered.has(setId)) errors.push(`Unregistered setId in words: ${setId}`);
    }
  }

  return { errors, warnings, stats };
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : null;
}

if (path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const target = process.argv[2] || 'src/quiz/bank/index.js';
  const expectedPath = getArg('--expected');
  const verbose = process.argv.includes('--verbose');
  const mod = await import(pathToFileURL(path.resolve(target)).href);
  const words = mod.QUIZ_WORDS || mod.default || Object.values(mod).find((v) => Array.isArray(v));
  if (!Array.isArray(words)) {
    console.error('Could not locate word array export in', target);
    process.exit(1);
  }
  const expected = expectedPath ? JSON.parse(fs.readFileSync(expectedPath, 'utf8')) : null;
  const quizSets = Array.isArray(mod.QUIZ_SETS) ? mod.QUIZ_SETS : null;
  const res = await validateWords(words, expected, quizSets);
  const s = res.stats;
  console.log(
    `SUMMARY: words=${s.words} questions=${s.questions} (blank=${s.byType.blank}, syn=${s.byType.synonym}, ant=${s.byType.antonym}) | diff(E=${s.byDifficulty.easy}, M=${s.byDifficulty.medium}, H=${s.byDifficulty.hard}) | sets=${Object.keys(s.bySetCounts).length} | ERRORS=${res.errors.length} WARNINGS=${res.warnings.length}`
  );
  if (verbose) {
    console.log(
      'STATS:',
      JSON.stringify(
        {
          ...s,
          bySetSyntaxCat: Object.fromEntries(
            Object.entries(s.bySetSyntaxCat).map(([k, v]) => [k, [...v].sort()])
          ),
        },
        null,
        2
      )
    );
  }
  if (res.errors.length > 0) {
    console.log(`ERRORS (${res.errors.length}):`);
    for (const e of res.errors) console.log('  ERROR:', e);
  }
  if (res.warnings.length > 0) {
    console.log(`WARNINGS (${res.warnings.length}):`);
    for (const w of res.warnings) console.log('  WARN:', w);
  }
  if (res.errors.length > 0 || res.warnings.length > 0) process.exit(1);
}
