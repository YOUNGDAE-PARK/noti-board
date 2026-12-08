import { WM_D01_WORDS } from './wm/WM-D01.js';
import { WM_D02_WORDS } from './wm/WM-D02.js';
import { WM_D03_WORDS } from './wm/WM-D03.js';
import { WM_D04_WORDS } from './wm/WM-D04.js';
import { WM_D05_WORDS } from './wm/WM-D05.js';
import { WM_D06_WORDS } from './wm/WM-D06.js';
import { WM_D07_WORDS } from './wm/WM-D07.js';
import { WM_D08_WORDS } from './wm/WM-D08.js';
import { WM_D09_WORDS } from './wm/WM-D09.js';
import { WM_D10_WORDS } from './wm/WM-D10.js';
import { WM_D11_WORDS } from './wm/WM-D11.js';
import { WM_D12_WORDS } from './wm/WM-D12.js';
import { WM_D13_WORDS } from './wm/WM-D13.js';
import { WM_D14_WORDS } from './wm/WM-D14.js';
import { WM_D15_WORDS } from './wm/WM-D15.js';
import { WM_D16_WORDS } from './wm/WM-D16.js';
import { WM_D17_WORDS } from './wm/WM-D17.js';
import { WM_D18_WORDS } from './wm/WM-D18.js';
import { WM_D19_WORDS } from './wm/WM-D19.js';
import { WM_D20_WORDS } from './wm/WM-D20.js';
import { WM_D21_WORDS } from './wm/WM-D21.js';
import { WM_D22_WORDS } from './wm/WM-D22.js';
import { WM_D23_WORDS } from './wm/WM-D23.js';
import { WM_D24_WORDS } from './wm/WM-D24.js';
import { WM_D25_WORDS } from './wm/WM-D25.js';
import { WM_D26_WORDS } from './wm/WM-D26.js';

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
  {
    id: 'WM-D05',
    bookId: 'wm',
    day: 'Day 05',
    label: 'Day 05',
    order: 5,
    wordCount: WM_D05_WORDS.length,
  },
  {
    id: 'WM-D06',
    bookId: 'wm',
    day: 'Day 06',
    label: 'Day 06',
    order: 6,
    wordCount: WM_D06_WORDS.length,
  },
  {
    id: 'WM-D07',
    bookId: 'wm',
    day: 'Day 07',
    label: 'Day 07',
    order: 7,
    wordCount: WM_D07_WORDS.length,
  },
  {
    id: 'WM-D08',
    bookId: 'wm',
    day: 'Day 08',
    label: 'Day 08',
    order: 8,
    wordCount: WM_D08_WORDS.length,
  },
  {
    id: 'WM-D09',
    bookId: 'wm',
    day: 'Day 09',
    label: 'Day 09',
    order: 9,
    wordCount: WM_D09_WORDS.length,
  },
  {
    id: 'WM-D10',
    bookId: 'wm',
    day: 'Day 10',
    label: 'Day 10',
    order: 10,
    wordCount: WM_D10_WORDS.length,
  },
  {
    id: 'WM-D11',
    bookId: 'wm',
    day: 'Day 11',
    label: 'Day 11',
    order: 11,
    wordCount: WM_D11_WORDS.length,
  },
  {
    id: 'WM-D12',
    bookId: 'wm',
    day: 'Day 12',
    label: 'Day 12',
    order: 12,
    wordCount: WM_D12_WORDS.length,
  },
  {
    id: 'WM-D13',
    bookId: 'wm',
    day: 'Day 13',
    label: 'Day 13',
    order: 13,
    wordCount: WM_D13_WORDS.length,
  },
  {
    id: 'WM-D14',
    bookId: 'wm',
    day: 'Day 14',
    label: 'Day 14',
    order: 14,
    wordCount: WM_D14_WORDS.length,
  },
  {
    id: 'WM-D15',
    bookId: 'wm',
    day: 'Day 15',
    label: 'Day 15',
    order: 15,
    wordCount: WM_D15_WORDS.length,
  },
  {
    id: 'WM-D16',
    bookId: 'wm',
    day: 'Day 16',
    label: 'Day 16',
    order: 16,
    wordCount: WM_D16_WORDS.length,
  },
  {
    id: 'WM-D17',
    bookId: 'wm',
    day: 'Day 17',
    label: 'Day 17',
    order: 17,
    wordCount: WM_D17_WORDS.length,
  },
  {
    id: 'WM-D18',
    bookId: 'wm',
    day: 'Day 18',
    label: 'Day 18',
    order: 18,
    wordCount: WM_D18_WORDS.length,
  },
  {
    id: 'WM-D19',
    bookId: 'wm',
    day: 'Day 19',
    label: 'Day 19',
    order: 19,
    wordCount: WM_D19_WORDS.length,
  },
  {
    id: 'WM-D20',
    bookId: 'wm',
    day: 'Day 20',
    label: 'Day 20',
    order: 20,
    wordCount: WM_D20_WORDS.length,
  },
  {
    id: 'WM-D21',
    bookId: 'wm',
    day: 'Day 21',
    label: 'Day 21',
    order: 21,
    wordCount: WM_D21_WORDS.length,
  },
  {
    id: 'WM-D22',
    bookId: 'wm',
    day: 'Day 22',
    label: 'Day 22',
    order: 22,
    wordCount: WM_D22_WORDS.length,
  },
  {
    id: 'WM-D23',
    bookId: 'wm',
    day: 'Day 23',
    label: 'Day 23',
    order: 23,
    wordCount: WM_D23_WORDS.length,
  },
  {
    id: 'WM-D24',
    bookId: 'wm',
    day: 'Day 24',
    label: 'Day 24',
    order: 24,
    wordCount: WM_D24_WORDS.length,
  },
  {
    id: 'WM-D25',
    bookId: 'wm',
    day: 'Day 25',
    label: 'Day 25',
    order: 25,
    wordCount: WM_D25_WORDS.length,
  },
  {
    id: 'WM-D26',
    bookId: 'wm',
    day: 'Day 26',
    label: 'Day 26',
    order: 26,
    wordCount: WM_D26_WORDS.length,
  },
];

export const QUIZ_WORDS = [
  ...WM_D01_WORDS,
  ...WM_D02_WORDS,
  ...WM_D03_WORDS,
  ...WM_D04_WORDS,
  ...WM_D05_WORDS,
  ...WM_D06_WORDS,
  ...WM_D07_WORDS,
  ...WM_D08_WORDS,
  ...WM_D09_WORDS,
  ...WM_D10_WORDS,
  ...WM_D11_WORDS,
  ...WM_D12_WORDS,
  ...WM_D13_WORDS,
  ...WM_D14_WORDS,
  ...WM_D15_WORDS,
  ...WM_D16_WORDS,
  ...WM_D17_WORDS,
  ...WM_D18_WORDS,
  ...WM_D19_WORDS,
  ...WM_D20_WORDS,
  ...WM_D21_WORDS,
  ...WM_D22_WORDS,
  ...WM_D23_WORDS,
  ...WM_D24_WORDS,
  ...WM_D25_WORDS,
  ...WM_D26_WORDS,
];
