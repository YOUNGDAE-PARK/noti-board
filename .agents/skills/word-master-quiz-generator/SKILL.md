---
name: word-master-quiz-generator
description: >-
  Generates, validates, and independently error-reviews v2 Word Master 수능 2000 English vocabulary quiz sets (1 day = 1 set)
  with Grade 1–3 speed-reading passages (<=3 sentences, <=55 words, <=CSAT vocabulary ceiling),
  19 syntactic patterns (A1–F2), 30/35/40s timers, zero sentence duplication,
  independent 7-point error review, and 100% offline glossary coverage for quiz.html.
  Use when generating new Word Master sets (Day 03–50), adding words, or expanding src/quiz/bank/wm/.
---

# Word Master 수능 2000 문제 생성 스킬

Word Master `Day 01`~`Day 50`(일별 40단어 = 1세트 `WM-DXX`)의 신규 세트 또는 단어 추가 시, 기존 은행(`src/quiz/bank/wm/`)과 동일한 품질·스키마·중복 0건·사전 100% 커버를 보장하기 위한 6단계 실행 런북입니다.

## 6단계 실행 워크플로우

### Step 1. 대상 단어 추출 (`extract_wm_days.py`)
원본 `Word_Master_수능2000.xlsx`(Drive ID: `1PFdxTuWNKuPrvjMCqhGOGZJZwwioJti5`)가 로컬 임시 경로에 없을 때만 내려받은 뒤 추출한다. *(저작권 보호상 `.xlsx`는 절대 커밋 금지)*

```powershell
if (-not (Test-Path "$env:TEMP\word_master.xlsx")) { gdrive readonly download 1PFdxTuWNKuPrvjMCqhGOGZJZwwioJti5 --out "$env:TEMP\word_master.xlsx" }
python .agents/skills/word-master-quiz-generator/scripts/extract_wm_days.py --xlsx "$env:TEMP\word_master.xlsx" --days 3 --json --out "$env:TEMP\wm_d03_expected.json"
```

### Step 2. 병렬 문항 작성 (20단어 × 2청크)
- 1일치 40단어를 **20단어씩 2개 청크**로 나누어 병렬 작성(2단어당 1개 비중복 주제 도메인 풀 배정, 두 청크 합산 `A1`–`F2` 균형 분배).
- 세부 규칙의 단일 기준은 아래 두 레퍼런스만 따른다:
  - [references/schema-and-rules.md](./references/schema-and-rules.md) — 난이도/시간/구문 배정표, 고3 어휘 상한, 3유형 규칙, v2 스키마 & 샘플
  - [references/syntax-matrix.md](./references/syntax-matrix.md) — `A1`~`F2` 19개 구문 기준표 및 `syntaxNote` 작성 기준

### Step 3. 세트 등록 (`WM-DXX.js` + `bank/index.js`)
1. `src/quiz/bank/wm/WM-DXX.js`에 `export const WM_DXX_WORDS = [ ... ];` 저장.
2. `src/quiz/bank/index.js`의 `QUIZ_SETS`와 `QUIZ_WORDS`에 순서대로 등록(`quizStore.js`·`quizView.js`는 `QUIZ_SETS`를 자동 참조하므로 UI 코드 수정 불필요):
   ```js
   import { WM_D03_WORDS } from './wm/WM-D03.js';
   // QUIZ_SETS에 추가: { id: 'WM-D03', bookId: 'wm', day: 'Day 03', label: 'Day 03', order: 3, wordCount: WM_D03_WORDS.length },
   // QUIZ_WORDS에 추가: export const QUIZ_WORDS = [...WM_D01_WORDS, ...WM_D02_WORDS, ...WM_D03_WORDS];
   ```

### Step 4. 기계적 통합 검증 (`validate_bank.mjs`)
전체 은행(`src/quiz/bank/index.js`)을 대상으로 `ERRORS=0 WARNINGS=0`이 될 때까지 수정한다.

```powershell
node .agents/skills/word-master-quiz-generator/scripts/validate_bank.mjs src/quiz/bank/index.js --expected "$env:TEMP\wm_d03_expected.json"
```

### Step 5. 독립 의미·오류 리뷰 (`references/review-rubric.md`)
작성자와 분리된 **독립 `research` 리뷰어 서브에이전트 2명**(20단어씩 청크 분할)을 병렬 호출해 [references/review-rubric.md](./references/review-rubric.md)의 7대 의미·논리 기준을 전수 검수한다.
- 보고된 `FAIL`을 수정(신규 고3 초과 희귀어는 `scripts/validate_bank.mjs`의 `BANNED_JARGON`에도 추가)하고 `validate_bank.mjs`를 재실행한다.
- 지문·보기를 새로 고쳐 쓴 문항만 표적 재검수하고(단순 `syntaxNote`·`gloss` 1줄 동기화는 재호출 생략) `FAIL=0`으로 확정한다.

### Step 6. 사전 동기화 (및 선택적 브라우저 검증)
```powershell
node .agents/skills/word-master-quiz-generator/scripts/audit_glossary.mjs --out-missing "$env:TEMP\missing_glossary.json"
```
- 누락 단어가 있으면 서브에이전트를 띄우지 말고 메인 에이전트가 `src/quiz/glossary.js`의 `GLOSSARY`(필요 시 `IRREGULAR_LEMMAS`)에 간결한 한국어 뜻을 바로 추가한 뒤 재실행해 `Missed: 0`을 확인한다.
- **검증 종료 기준**: 데이터 세트(`WM-DXX.js`, `bank/index.js`, `glossary.js`)만 추가·수정한 경우에는 Step 4 `validate_bank.mjs` + Step 6 `audit_glossary.mjs` 통과로 검증을 마친다. `quiz.html`·`quiz.css`·`src/quiz/*.js` 앱 로직을 함께 변경한 경우에만 로컬 서버에서 `quiz.html?selftest=1` (`window.__quizSelftest.allPassed === true`)을 추가 실행한다.
