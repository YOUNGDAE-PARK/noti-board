# 영어 단어 퀴즈 문제 생성 가이드

`quiz.html`의 문제를 새로 만들거나 단어를 추가할 때 따르는 기준입니다.
이 문서만 보고도 같은 품질의 문항을 이어서 만들 수 있게, 데이터 원본·출제 규칙·검증 절차를 순서대로 정리했습니다.

- 퀴즈 화면: `quiz.html` (`https://yunha-noti-board.pages.dev/quiz.html`)
- 문제 데이터: `src/quiz/data.js` (구 `src/quiz/words.js`는 `b3d8744`에서 이 파일로 합쳐졌습니다. **현재 실제 스키마는 `data.js`입니다.**)
- 배틀 규칙(제한 시간·점수): `src/quiz/battle.js`
- 진행 기록: `src/quiz/quizStore.js` / 누적 오답: `src/quiz/lifetime.js`

---

## 1. 원본 단어 데이터와 매핑

### 1-1. 원본 파일

| 파일 | 용도 |
| --- | --- |
| `downloads/Word_Master_수능2000.xlsx` | 표제어·Day·뜻의 **원본**. 문항의 단어·Day·뜻은 이 표기를 그대로 따릅니다. |
| `downloads/Word_Master_고등_수능2000_2026_단어리스트.pdf` | 표기 확인용 보조 자료(대조용). |

`Sheet1` 구조(2,000단어, 1행은 머리글):

| 열 | 예시 | 퀴즈 데이터로 옮길 때 |
| --- | --- | --- |
| `단어장` | `워드마스터_수능2000_2018` | 사용하지 않음 |
| `Index` | `1` | 사용하지 않음(정렬 확인용) |
| `항목` | `Day 01` | `day`에 그대로 (`Day 01` 형식 유지) |
| `단어` | `provide ` (끝에 공백 있음) | `word`, `id`에 쓸 때 **앞뒤 공백 제거** |
| `뜻` | `공급하다, 준비하다` | `meaning`에 그대로(쉼표·괄호·`[ ]` 표기 유지) |

### 1-2. 원본 → `QUIZ_WORDS` 매핑

```js
{
  id: 'provide',            // 표제어 소문자. 문항 ID의 앞부분이 됨 (변경 금지)
  day: 'Day 01',            // xlsx `항목`
  word: 'provide',          // xlsx `단어` (trim)
  meaning: '공급하다, 준비하다', // xlsx `뜻`
  pos: '동사',               // 품사 — 원본에 없으므로 뜻을 보고 판단
  forms: 'provide - provided - provided',
  related: {
    synonyms: 'supply, offer, furnish',
    antonyms: 'withhold, deny',
  },
  blank: { ... },           // 문장 빈칸 문항 (필수)
  synonym: { ... },         // 유의어·유사어 문항 (필수)
  antonym: { ... },         // 반의어 문항 (진짜 반의어가 있을 때만)
}
```

- `pos`: `동사` / `명사` / `형용사` / `부사` 중 하나. 원본 뜻의 첫 의미를 기준으로 정합니다.
- `forms`: 동사는 `원형 - 과거형 - 과거분사`, 명사는 `단수 - 복수`처럼 실제로 쓰는 형태만 적습니다. 해당 없으면 `-`.
- `related`: 사전에 확인되는 유의어 2~3개, 반의어 1~3개. `synonym`·`antonym` 문항의 오답을 고를 때 재료로 씁니다.
- 현재 데이터: 단어 10개 × (빈칸 10 + 유의어 10 + 반의어 5) = **문항 25개**.

---

## 2. 유형별 출제 기준

### 2-1. 문장 빈칸 (`blank`) — 제한 시간 20초

**문장**
- **고1~2 모의고사 수준의 자연스러운 단일 문장** 하나. 두 문장을 이어 붙이거나 대화체를 섞지 않습니다.
- 길이는 대략 **12~30단어**. 문맥만 읽고 정답을 추론할 수 있을 만큼 단서(주제·목적어·부사구)를 넣고, 그 이상 늘리지 않습니다.
- 빈칸은 문장에 **정확히 한 곳**, `___`(밑줄 3개)로 표시합니다.
  - 예: `Instead of throwing them away, she decided to ___ her old books to the school library.`
- 빈칸 위치는 주로 **동사 자리** 또는 **핵심 명사 자리**. 전치사·관사·접속사는 빈칸으로 내지 않습니다(문법 문제가 아니라 어휘 문제).
- 고유명사·브랜드명·숫자에 의존하는 문맥은 피합니다.

**보기(4지선다)**
- 정답은 `word`(표제어) **그대로**. 문장 속 시제·수에 맞춰 변형하지 않습니다(빈칸은 원형으로).
- 오답 3개는 **정답과 같은 품사**로 채웁니다.
  - 동사 문제 → 동사 3개, 명사 문제 → 명사 3개.
- 오답은 **문맥으로 명확히 배제**되어야 합니다. 뜻이 살짝 겹쳐 두 개가 정답처럼 보이는 보기는 금지합니다.
- 시제·수·목적어 호응이 문장과 어긋나는 오답을 섞으면 변별력이 좋아집니다.
  - `donate + 사물 + to + 단체` 문맥에 `borrow`, `hide`, `refuse`처럼 목적어·전치사와 맞지 않는 동사를 배치.
- 각 보기에는 `gloss`(한국어 뜻)를 답니다. 정답 보기의 gloss는 `meaning`과 같게 씁니다.

**해석·포인트**
- `translation`: 빈칸을 채운 **완전한 문장의 자연스러운 한국어 해석**. 직역투(`~할 것이다` 반복)보다 읽히는 문장으로.
- `tip`: 이 단어를 기억하는 데 실제로 도움이 되는 한 줄 — 문법 패턴(`provide A with B`), 콜로케이션, 혼동어 구분 중 하나.

### 2-2. 유의어·유사어 (`synonym`) — 제한 시간 18초

**문장**
- 대상 단어·어구를 `{{ }}`로 감쌉니다. 화면에서 밑줄로 표시됩니다.
  - 예: `She has {{donated}} more than half of her salary to medical charities.`
- 대상은 **문장 안에서 실제로 쓰인 형태**(시제·수 일치)로 감쌉니다. 표제어 원형이 문장에 없으면 원형을 억지로 넣지 않습니다.
- 문장 길이는 빈칸 유형과 같은 기준(12~30단어, 단일 문장).

**정답 기준 — "문장에 그대로 넣어도 말이 되는가"**
- 정답 보기는 밑줄 친 말과 **같은 품사·같은 형태(시제/수)** 이면서, **그 문장에 그대로 대입해도 의미가 통하는** 말이어야 합니다.
  - `donated` → `contributed` (O) / `contribute` (X, 시제 불일치)
- 완전한 동의어가 아니어도 **문맥상 대체 가능**하면 정답으로 인정합니다(`provide ≈ supply ≈ offer`).
- 반대로, 대체하면 의미가 달라지거나 어색해지는 말은 오답입니다.

**오답 구성(변별력)**
- 같은 품사·같은 형태의 단어 3개.
- 다음 중 최소 두 가지 성격을 섞습니다.
  1. 반대 의미(`receive`, `reduce`)
  2. 소리·철자가 비슷한 혼동어
  3. 문맥과 무관한 같은 품사 단어
- 정답과 오답이 "뜻이 겹쳐서 둘 다 맞다"고 주장될 수 있는 조합은 피합니다. 미묘한 뉘앙스 차이만 있는 근접 동의어는 정답 후보에서 제외하거나, 문장을 그 차이가 드러나는 것으로 바꿉니다.
- `tip`에는 대체 관계를 한 줄로: `provide ≈ supply ≈ offer: 필요한 것을 주다.`

**`related.synonyms`와의 관계**
- `related.synonyms`는 해설 패널에 보여 주는 참고 목록이고, `synonym.answer`는 그중 문장에 실제로 대입 가능한 하나입니다. 둘이 어긋나지 않게 씁니다.

### 2-3. 반의어 (`antonym`) — 제한 시간 15초

**가장 중요한 원칙 — 억지 반의어 금지**
- **의미상 진짜 반대 관계가 성립하는 단어만** 출제합니다.
- "반대말을 만들 수는 있지만 실제로 그렇게 쓰지 않는 말"은 내지 않습니다.
  - `provide` ↔ `withhold` (O: 주다 ↔ 주지 않고 쥐고 있다)
  - `donate` ↔ `receive` (O)
  - `receipt`(영수증) ↔ `?` (X: 자연스러운 반의어가 없음)
- 명사 중에는 반의어가 성립하지 않는 경우가 많습니다. **깔끔한 반의어가 없으면 `antonym` 블록 자체를 넣지 않습니다.** `buildQuestion`이 해당 유형을 자동으로 건너뛰므로, 문항 수가 줄어드는 것이 정상입니다.
  - 현재 `receipt`, `curriculum`, `symptom`, `literature`, `recipe`는 반의어 문항을 넣지 않았습니다.
- 문장은 **표제어가 쓰인 그 의미**에서 반대가 성립해야 합니다. 다의어는 문장 속 의미를 먼저 확정하고 반의어를 고릅니다.

**문장**
- `{{ }}`로 대상 표시, 단일 문장, 빈칸·유의어와 같은 길이 기준.
- 정답이 "반대"라는 것을 문맥이 흔들지 않게, 대상 단어의 의미가 분명한 문장을 씁니다.

**보기 구성**
- 정답 1개: 문장 속 의미의 **진짜 반의어**.
- 오답 3개:
  - 1개 이상은 **유의어**(대상 단어와 같은 방향) — 뜻만 보고 "아무거나 반대쪽"을 고르지 못하게 합니다.
  - 나머지는 같은 품사의 무관한 단어.
- 유의어와 반의어를 보기에 함께 두면 "의미 방향"을 판단해야 하므로 변별력이 올라갑니다.
  - 예: `withhold`(정답) / `supply` / `offer` / `donate`
- `tip`에는 왜 그 단어가 반대인지 한 줄: `withhold = hold back, refuse to give.`

---

## 3. 공통 품질·배틀 기준

### 3-1. 4지선다 보기

- 모든 문항은 **보기 정확히 4개**. 3개·5개는 화면과 키보드(1~4) 안내가 깨집니다.
- 보기 `text`는 **서로 중복되지 않아야** 하고, 정답 보기의 `text`는 `answer`와 **글자 단위로 일치**해야 합니다.
  - 일치하는 보기가 없으면 `buildQuestion`이 `[quiz] id:type 정답 보기가 options에 없습니다` 오류를 던져 페이지가 뜨지 않습니다.
- 보기 순서는 코드가 정합니다. **정답 위치를 손으로 배치하지 않습니다.**
  - `shuffleOptions(question)`이 문항 `id`를 해시한 고정 시드로 섞으므로, 같은 문항은 항상 같은 순서로 보입니다(새로고침해도 유지). 정답 위치는 문항마다 자연스럽게 분산됩니다.
- 각 보기에 `gloss`(한국어 뜻)를 반드시 답니다. 해설 패널의 보기별 뜻풀이에 그대로 쓰입니다.

### 3-2. JavaScript 데이터 스키마

`src/quiz/data.js`의 `QUIZ_WORDS`(원본) → `buildQuestion()` → `QUIZ_QUESTIONS`(화면용) 순서로 만들어집니다.

**원본 항목 (`QUIZ_WORDS[n]`)**

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | string | 표제어 소문자. 문항 ID 앞부분, 누적 오답 통계의 키 |
| `day` | string | `Day 01` 형식 |
| `word` | string | 표제어 |
| `meaning` | string | 한국어 뜻(원본 표기) |
| `pos` | string | `동사`/`명사`/`형용사`/`부사` |
| `forms` | string | 변화형 |
| `related.synonyms` | string | 유의어 목록(쉼표 구분) |
| `related.antonyms` | string | 반의어 목록(쉼표 구분) |
| `blank` / `synonym` / `antonym` | object | 유형별 문항 원본(아래) |

**유형별 원본 (`blank` 등)**

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `sentence` | string | 빈칸은 `___`, 유의어·반의어는 `{{단어}}` |
| `translation` | string | 자연스러운 한국어 해석 |
| `answer` | string | 정답 보기의 `text`와 정확히 일치 |
| `options` | array | `{ text, gloss }` 4개 |
| `tip` | string | 한 줄 포인트 |

**화면용 문항 (`QUIZ_QUESTIONS[n]`, `buildQuestion`이 생성)**

```js
{
  id: 'provide:blank',   // `${wordId}:${typeId}` — 저장 키이므로 변경 금지
  wordId: 'provide',
  type: 'blank',         // blank | synonym | antonym
  typeLabel: '문장 빈칸',
  typeShort: '빈칸',
  day: 'Day 01',
  word: 'provide',
  meaning: '공급하다, 준비하다',
  pos: '동사',
  forms: 'provide - provided - provided',
  related: { synonyms: '...', antonyms: '...' },
  sentence: '... ___ ...',
  translation: '...',
  answer: 'provide',
  options: [{ text: 'provide', gloss: '...' }, ...],
  tip: '...',
}
```

### 3-3. ID 명명 규칙 (누적 오답 통계 보호)

| 대상 | 규칙 | 예 |
| --- | --- | --- |
| 단어 ID | 표제어 소문자, 공백·기호 없이 | `provide` |
| 문항 ID | `` `${wordId}:${typeId}` `` | `provide:blank` |
| 저장 키 | 아래 표 참고 | `yunha_english_quiz_lifetime_wrong_v1` |

- **이미 배포된 문항의 ID는 절대 바꾸지 않습니다.** 누적 오답(`lifetime.js`)과 진행 기록이 문항 ID로 묶여 있기 때문입니다.
- 문장·보기·해설을 고치는 것은 **같은 ID 안에서 수정**합니다. 새 ID로 만들면 그 문항의 누적 오답 이력이 새 문항과 이어지지 않습니다.
- 단어의 철자 자체가 틀렸던 경우처럼 부득이 ID를 바꿔야 하면, 바뀐 ID의 통계는 화면에서 더 이상 집계되지 않고(다음 누적 오답 기록 때 정리됨) 기존 문항의 이력도 끊깁니다. 바꾸기 전에 반드시 이유를 커밋 메시지에 남깁니다.
- 유형 ID(`blank`/`synonym`/`antonym`)와 `QUIZ_TYPES`의 `label`·`short`·`hint`도 화면·저장에 쓰이므로 함부로 바꾸지 않습니다.

### 3-4. 저장 키

| 키 | 내용 | 지워지는가 |
| --- | --- | --- |
| `yunha_english_quiz_v2` | 이 브라우저의 진행 기록(모드·위치·답) | "기록 지우고 새 배틀"로 지워짐 |
| `yunha_english_quiz_battle_v1` | 최고 점수·최대 콤보·최고 정답률 | 유지(더 좋은 기록만 갱신) |
| `yunha_english_quiz_battle_run_v1` | 진행 중인 한 판(HP·점수) | 새 판 시작 시 덮어씀 |
| `yunha_english_quiz_lifetime_wrong_v1` | **문항별 누적 틀린 횟수·마지막 오답 시각** | **어떤 버튼으로도 지워지지 않음** |

누적 오답 구조:

```json
{
  "version": 1,
  "wrong": {
    "provide:blank": { "wrongCount": 3, "lastWrongAt": 1796535092106 }
  }
}
```

### 3-5. 난이도·제한 시간

`battle.js`의 `BATTLE_RULES`가 단일 기준입니다.

| 유형 | 제한 시간 | 근거 |
| --- | --- | --- |
| `blank` | 20초 | 문장을 읽고 문맥을 판단하는 시간 |
| `synonym` | 18초 | 문장 + 대체 가능성 판단 |
| `antonym` | 15초 | 방향(반대) 판단은 상대적으로 빠름 |
| 알 수 없는 유형 | 20초 | `fallbackTimeLimit` |

- 오답·시간 초과 1회당 집중력 −20(5회면 게임 오버), 정답 기본 100점 + 남은 시간 비율 × 100점, 콤보 배율 ×1.0~×3.0.
- 새 유형을 추가할 때는 `timeLimits`에도 시간을 넣고, 이 표를 갱신합니다.

---

## 4. 신규 단어·Day 확장 절차

새 단어를 추가할 때 이 순서를 그대로 따릅니다.

### 체크리스트

- [ ] **1. 원본 확인** — `Word_Master_수능2000.xlsx` `Sheet1`에서 해당 단어의 `Index`·`항목(Day)`·`단어`·`뜻`을 확인하고, 단어의 앞뒤 공백을 제거한다.
- [ ] **2. 중복 확인** — `src/quiz/data.js`의 `QUIZ_WORDS`에 같은 `id`가 없는지 확인한다. 있으면 새로 만들지 말고 기존 항목을 고친다.
- [ ] **3. 항목 추가** — `QUIZ_WORDS` **배열 끝에** 새 객체를 추가한다(기존 항목의 순서를 바꾸지 않는다).
  - `id`, `day`, `word`, `meaning`, `pos`, `forms`, `related`를 채운다.
  - 참고: 전체 혼합 덱은 배열을 고정 시드로 섞어 만들기 때문에, 단어를 추가하면 혼합 모드의 문제 순서가 달라진다(문항 ID·유형별 덱 순서는 그대로). 저장된 진행 위치가 다른 문제를 가리킬 수 있으므로, 배포 후에는 “기록 지우고 새 배틀”로 시작하는 편이 깔끔하다.
- [ ] **4. `blank` 작성** — 단일 문장(12~30단어), `___` 한 곳, 같은 품사 오답 3개 + `gloss`, 정답은 표제어 그대로, 자연스러운 `translation`, 한 줄 `tip`.
- [ ] **5. `synonym` 작성** — `{{ }}` 표시, 문장에 대입 가능한 같은 형태의 정답, 변별력 있는 오답 3개, 대체 관계를 밝히는 `tip`.
- [ ] **6. `antonym` 판단** — 진짜 반의어가 있을 때만 작성. 없으면 **블록을 통째로 생략**한다(억지 반의어 금지).
- [ ] **7. 정답 일치 확인** — 각 `answer`가 `options[].text` 중 하나와 정확히 같은지 눈으로 대조한다. (다르면 페이지가 오류로 멈춘다.)
- [ ] **8. 문항 수 갱신 확인** — `QUIZ_QUESTIONS`는 자동 계산된다. README의 "단어 10개" 같은 숫자 설명이 있으면 함께 고친다.
- [ ] **9. 셀프테스트** — 로컬에서 페이지를 띄우고 `quiz.html?selftest=1`을 연다.
  - `node server.js`(Windows: `start-local.cmd`) 또는 아무 정적 서버(`python3 -m http.server 8000`)로 저장소 루트를 연다.
  - 콘솔의 `[Quiz Battle Selftest]`와 `window.__quizSelftest.allPassed === true`를 확인한다.
- [ ] **10. 실제 클릭 확인** — 전체 혼합 / 새 유형 / 오답풀기 탭에서 새 문항이 뜨는지, 보기 4개·정답 채점·해설·배지가 정상인지 확인한다. 새 단어를 틀리면 누적 오답 배지(`누적 오답 1회`)가 붙는지도 본다.
- [ ] **11. 커밋** — `feat(quiz): add <word> questions`처럼 단어·유형을 남기고, `main`에 푸시하면 Cloudflare Pages로 자동 배포된다.

### 새 단어 예시

```js
{
  id: 'analyze',
  day: 'Day 07',
  word: 'analyze',
  meaning: '분석하다',
  pos: '동사',
  forms: 'analyze - analyzed - analyzed',
  related: {
    synonyms: 'examine, inspect, evaluate',
    antonyms: 'ignore, overlook',
  },
  blank: {
    sentence:
      'Before making a final decision, the researchers decided to ___ the data collected over the past three years.',
    translation:
      '최종 결정을 내리기 전에 연구진은 지난 3년간 수집한 데이터를 분석하기로 했다.',
    answer: 'analyze',
    options: [
      { text: 'analyze', gloss: '분석하다' },
      { text: 'postpone', gloss: '연기하다' },
      { text: 'donate', gloss: '기부하다' },
      { text: 'hesitate', gloss: '주저하다' },
    ],
    tip: 'analyze + data/results: 자료를 뜯어보고 의미를 찾아내다.',
  },
  synonym: {
    sentence: 'The team will {{analyze}} the survey results before the meeting.',
    translation: '팀은 회의 전에 설문 결과를 분석할 것이다.',
    answer: 'examine',
    options: [
      { text: 'examine', gloss: '조사하다, 살펴보다' },
      { text: 'announce', gloss: '발표하다' },
      { text: 'collect', gloss: '수집하다' },
      { text: 'ignore', gloss: '무시하다' },
    ],
    tip: 'analyze ≈ examine ≈ inspect: 자세히 들여다보고 판단하다.',
  },
  antonym: {
    sentence: 'The report {{analyzed}} every complaint from the customers in detail.',
    translation: '그 보고서는 고객의 모든 불만을 자세히 분석했다.',
    answer: 'overlook',
    options: [
      { text: 'overlook', gloss: '간과하다, 못 보고 넘기다' },
      { text: 'examine', gloss: '조사하다' },
      { text: 'inspect', gloss: '점검하다' },
      { text: 'evaluate', gloss: '평가하다' },
    ],
    tip: 'analyze(자세히 살피다)의 반대는 overlook(보지 않고 넘기다)입니다.',
  },
},
```

---

## 5. 자주 하는 실수

| 실수 | 결과 | 예방 |
| --- | --- | --- |
| `answer`와 보기 `text` 불일치 | 페이지 로드 시 예외, 퀴즈 전체가 뜨지 않음 | 7단계 대조 |
| 보기 3개·5개 | 키보드 1~4 안내·레이아웃 깨짐 | 항상 4개 |
| 같은 뜻 보기 2개 | 정답이 둘로 보여 학습 효과 상실 | 대입 테스트로 오답 확정 |
| 억지 반의어 | 학생이 "정답이 왜 이거냐"고 되묻는 문항 | 반의어가 없으면 유형 생략 |
| 기존 문항 `id` 변경 | 그 문항의 누적 오답 이력이 끊김 | 같은 ID 안에서 수정 |
| 보기 순서를 손으로 바꿈 | 코드가 다시 섞어 무효 | 정답 위치는 코드에 맡김 |
| 시제·수 불일치 오답만 배치 | 소거법으로 너무 쉽게 풀림 | 의미 변별 오답을 섞기 |
| `{단어}` 한 겹 | 밑줄 표시가 안 됨 | `{{단어}}` 두 겹 |

---

## 6. 관련 파일

| 파일 | 역할 |
| --- | --- |
| `src/quiz/data.js` | 단어·문항 원본, `QUIZ_TYPES`, `buildDeck`, `shuffleOptions` |
| `src/quiz/quizStore.js` | 모드·진행 위치·답 저장, 누적 오답 기록, 오답풀기 덱 정렬 |
| `src/quiz/lifetime.js` | 누적 오답 영구 저장소(삭제 API 없음), 취약 단어 집계 |
| `src/quiz/battle.js` | 집중력·콤보·점수·제한 시간, 최고 기록 |
| `src/quiz/quizView.js` | 아레나 HUD·문제 카드·배지·복습/취약 단어 패널 렌더링 |
| `src/quiz/selftest.js` | `?selftest=1` 규칙·저장·화면 자기 점검 |
| `quiz.css` | 아레나 스타일 |
