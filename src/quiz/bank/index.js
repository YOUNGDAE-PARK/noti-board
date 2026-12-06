import { WM_D01_WORDS } from './wm/WM-D01.js';
import { WM_D02_WORDS } from './wm/WM-D02.js';
import { WM_D03_WORDS } from './wm/WM-D03.js';
import { WM_D04_WORDS } from './wm/WM-D04.js';

export const QUIZ_BOOKS = [
  {
    id: 'wm',
    title: 'Word Master 수능 2000',
    shortTitle: 'Word Master',
    description: '고1~고3 수능 필수 어휘 · 1일 1세트(40단어)',
    available: true,
    totalSets: 50,
  },
  {
    id: 'nv',
    title: '능률 VOCA 어원편',
    shortTitle: '능률 VOCA',
    description: '어원·파생어 중심 확장 어휘 (순차 구축 예정)',
    available: false,
    totalSets: 67,
  },
];

export const QUIZ_SETS = [
  {
    id: 'WM-D01',
    bookId: 'wm',
    day: 'Day 01',
    label: 'Day 01',
    order: 1,
    wordCount: WM_D01_WORDS.length,
  },
  {
    id: 'WM-D02',
    bookId: 'wm',
    day: 'Day 02',
    label: 'Day 02',
    order: 2,
    wordCount: WM_D02_WORDS.length,
  },
  {
    id: 'WM-D03',
    bookId: 'wm',
    day: 'Day 03',
    label: 'Day 03',
    order: 3,
    wordCount: WM_D03_WORDS.length,
  },
  {
    id: 'WM-D04',
    bookId: 'wm',
    day: 'Day 04',
    label: 'Day 04',
    order: 4,
    wordCount: WM_D04_WORDS.length,
  },
];

export const QUIZ_WORDS = [...WM_D01_WORDS, ...WM_D02_WORDS, ...WM_D03_WORDS, ...WM_D04_WORDS];
