# v2 스키마 및 출제 규칙 (Word Master 수능 2000)

Word Master 문제 은행(`src/quiz/bank/wm/`)의 모든 단어·문항은 아래 단일 기준을 따릅니다.

## 1. 난이도 · 분량 · 시간 · 구문 배정 (단일 기준표)

| 난이도 (`difficulty`) | 학년 (`gradeLevel`) | 문장 수 (`sentenceCount`) | 단어 수 (상한) | 제한 시간 | 구문 개수 & 허용 코드 (`A1`~`F2`) |
| --- | --- | --- | --- | --- | --- |
| `easy` (하) | `G1` | **1문장** | 12~22 (최대 **25**) | **30초** | **0~1개** (`B1`, `D2`, `E2`, `F2`만 허용) |
| `medium` (중) | `G2` | **1~2문장** | 22~36 (최대 **40**) | **35초** | **정확히 1개** (`A1`~`F2` 전체, `A3`~`F2` 권장) |
| `hard` (상) | `G3` | **2~3문장** (상한 3) | 36~52 (최대 **55**) | **40초** | **1~2개** (`A1`~`F2` 전체; 3문장·55단어 상한 준수) |

- 시간 연장: `+10초`, 세트당 최대 3회 / 문항당 1회 (앱 자동 처리).

## 2. 어휘 상한 · 음성 · 스포일러 규칙

1. **고3/수능 어휘 상한**: GRE·대학원·전문 분야 희귀어는 금지하며 고1~고3 교과서·EBS·수능 수준 어휘로만 작성한다. (`validate_bank.mjs`의 `BANNED_JARGON`이 전체 금지어 목록을 강제함)
   - 대체 예시: `amygdala` → `brain region`, `horologist` → `watchmaker`, `subglacial` → `under-ice`, `aphids` → `harmful insects`, `sourdough` → `fresh bread`
2. **문장 분리 & TTS 호환**: `Dr.`, `Mr.`, `U.S.`, `e.g.`, `i.e.` 등 마침표 약어 금지 (`doctor`, `the United States`, `for example`로 풀어쓰기).
3. **스포일러 방지**: `blank` 지문에 정답 단어·동일 어근 파생어(`international` 문제의 `national` 등) 노출 금지.

## 3. 유형별 출제 & 4지선다 규칙

- **`blank` (필수)**: 빈칸 `___` 정확히 1개, `answer === word` 원형. `therefore`/`despite` 등도 품사 위치에 맞게 배치하고 `pos-trap` 활용. 오답 3개는 원칙적으로 정답과 동일 품사(품사 구분 문항은 예외).
- **`synonym` (필수)**: 밑줄 `{{ }}` 정확히 1개. 세트 내 **`targetKind: 'phrase'` 비율 ≥ 35%** (40단어 기준 14문항 이상). 대입 시 시제·수·문법 호응 유지.
- **`antonym` (조건부)**: **억지 반의어 금지** (`service`, `research`, `emotion`, `despite`, `therefore` 등 자연스러운 1:1 반의어가 없으면 블록 통째 생략). 출제 시 `distractorType: 'near-synonym'` **1개 이상** 포함.
- **`options` (공통 4개)**: `{ text, gloss, distractorType }` 형태, 고유 `text` 4개. 정답 1개(`distractorType: null`), 오답 3개(`'antonym' | 'confusable' | 'pos-trap' | 'context-mismatch' | 'near-synonym' | 'syntax-trap'`).

## 4. 단어 객체 v2 스키마 & 검증된 기준 예시

```js
{
  id: 'wm:provide',
  bookId: 'wm',
  setId: 'WM-D01',              // 1일치 = 1세트 (WM-D01 ~ WM-D50)
  day: 'Day 01',                // xlsx 원본 Day
  word: 'provide',              // trim() 완료 표제어
  meaning: '공급하다, 준비하다',  // xlsx 원본 뜻
  pos: '동사',                  // 동사 | 명사 | 형용사 | 부사 | 전치사 | 접속사
  forms: 'provide - provided - provided',
  related: { synonyms: ['supply', 'offer', 'furnish'], antonyms: ['withhold', 'deprive'], confusables: ['prevent', 'provoke', 'divide'] },
  tags: ['pos:verb', 'topic:urban-infrastructure'],
  blank: {
    difficulty: 'medium', gradeLevel: 'G2', sentenceCount: 2, targetKind: 'word', clueType: 'cause-effect',
    syntaxCodes: ['C1'],
    syntaxNote: '[C1] buried beneath older neighborhoods는 Water mains를 수식하는 과거분사구이며 첫 문장의 본동사는 leak입니다.',
    sentence: 'Water mains buried beneath older neighborhoods often leak before crews detect any drop in pressure. Upgrading those aging pipes will ___ clean drinking water to thousands of apartments during dry summer months.',
    translation: '오래된 주택가 아래에 묻힌 상수도 본관은 작업자들이 수압 저하를 감지하기 전에 종종 누수된다. 그 노후 배관을 교체하면 가문 여름철 동안 수천 가구에 깨끗한 식수를 공급할 수 있을 것이다.',
    answer: 'provide',
    options: [
      { text: 'provide', gloss: '공급하다, 제공하다', distractorType: null },
      { text: 'withhold', gloss: '보류하다, 주지 않다', distractorType: 'antonym' },
      { text: 'prevent', gloss: '막다, 예방하다', distractorType: 'confusable' },
      { text: 'neglect', gloss: '방치하다, 소홀히 하다', distractorType: 'context-mismatch' },
    ],
    tip: 'provide A to B (또는 provide B with A): B에게 A를 공급하다.',
  },
  synonym: {
    difficulty: 'easy', gradeLevel: 'G1', sentenceCount: 1, targetKind: 'phrase', clueType: 'collocation',
    syntaxCodes: [], syntaxNote: '',
    sentence: 'Neighborhood shelters {{provide refuge for}} residents whenever winter storms knock out local power lines.',
    translation: '겨울 폭풍으로 지역 전력선이 끊길 때마다 동네 대피소는 주민들에게 피난처를 제공한다.',
    answer: 'offer safety to',
    options: [
      { text: 'offer safety to', gloss: '~에게 안전을 제공하다', distractorType: null },
      { text: 'deny entry to', gloss: '~의 출입을 거부하다', distractorType: 'antonym' },
      { text: 'provoke trouble for', gloss: '~에게 문제를 일으키다', distractorType: 'confusable' },
      { text: 'charge fees to', gloss: '~에게 요금을 부과하다', distractorType: 'context-mismatch' },
    ],
    tip: 'provide refuge for ≈ offer safety to: 안전한 피난처를 내어 주다.',
  },
  antonym: {
    difficulty: 'easy', gradeLevel: 'G1', sentenceCount: 1, targetKind: 'word', clueType: 'contrast',
    syntaxCodes: ['D2'], syntaxNote: '[D2] either A or B 상관접속사 구조로 두 선택지를 대비합니다.',
    sentence: 'City planners must either {{provide}} clear pedestrian signage at intersections or risk daily traffic confusion.',
    translation: '도시 계획가들은 교차로에 명확한 보행자 표지판을 제공하거나, 아니면 매일 일어나는 교통 혼란을 감수해야 한다.',
    answer: 'withhold',
    options: [
      { text: 'withhold', gloss: '보류하다, 주지 않다', distractorType: null },
      { text: 'supply', gloss: '공급하다', distractorType: 'near-synonym' },
      { text: 'deliver', gloss: '전달하다, 제공하다', distractorType: 'near-synonym' },
      { text: 'divide', gloss: '나누다, 분할하다', distractorType: 'confusable' },
    ],
    tip: '필요한 것을 내어 주는 provide의 반대는 쥐고 주지 않는 withhold입니다.',
  },
  // 전치사·접속사(예: despite, therefore)는 antonym 블록을 생략하고 options에 pos-trap('although', 'because' 등)을 활용한다.
}
```
