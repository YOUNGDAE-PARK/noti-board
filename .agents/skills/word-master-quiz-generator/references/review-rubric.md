# 독립 의미·오류 리뷰 기준표 (`review-rubric.md`)

`validate_bank.mjs`가 형식·길이·중복·고정 스포일러를 자동 검증하므로, 독립 리뷰어 패스(작성자와 분리된 `research` 서브에이전트)는 **20단어씩 2개 청크(1~20, 21~40)** 로 나누어 아래 **의미·논리·정합성 7대 기준**만 고신호(`FAIL` 전용)로 검수합니다. 사소한 문체 선호는 `FAIL`로 잡지 않습니다.

## 1. 7대 의미·오류 리뷰 기준 (`FAIL` 판정)

| 번호 | 카테고리 | 핵심 점검 & `FAIL` 조건 |
| --- | --- | --- |
| **Cat 1** | **정답 유일성 (복수 정답)** | 오답 3개를 각각 빈칸/밑줄/반의어 자리에 대입해 하나라도 문법·문맥상 자연스럽게 성립하면 `FAIL`. |
| **Cat 2** | **문법·대입 호응 (`blank`/`synonym`)** | 정답 대입 시 시제, 수일치, 관사(`a/an`), 전치사 연어, 품사 호응이 깨지면 `FAIL`. |
| **Cat 3** | **반의어 타당성 (`antonym`)** | 지문 속 다의어의 **특정 문맥 의미**와 정확히 대립하는지(억지 반의어면 삭제 대상), 그리고 `near-synonym` 오답이 실제로 문맥상 유사어 역할을 하는지 검증. |
| **Cat 4** | **구문 실재성 (`A1`–`F2`)** | `syntaxCodes`가 `syntax-matrix.md` 기준(예: `A4` 10단어 이상)대로 실제 `sentence`에 구현되어 있고 `syntaxNote` 설명·인용이 지문과 일치하는지 확인. |
| **Cat 5** | **고3 어휘 상한 (신규 희귀어)** | `validate_bank.mjs` `BANNED_JARGON`에 미등록된 GRE·전문 희귀어 발견 시 `FAIL` (수정 + `BANNED_JARGON` 추가). |
| **Cat 6** | **어근 스포일러 & 연어 자연성** | `validate_bank.mjs`가 못 잡는 우회 스포일러(예: 동일 어근 파생어 `provider`/`provision`)나 부자연스러운 영어 연어(`Front-page radio` 등)·비문이 있으면 `FAIL`. |
| **Cat 7** | **해석·해설 정합성** | `translation` 오역·누락, `options[].gloss` 오류, `distractorType` 오분류, `tip`·`clueType` 모순 시 `FAIL`. |

## 2. 표준 리뷰 출력 형식

맡은 20단어 청크의 전 문항(`blank`, `synonym`, `antonym`) 검수 후 아래 형식으로만 보고한다 (`Question ID`는 `wm:<word>:<type>` 표기).

```text
Reviewed: 20 words / 48 questions | FAIL: 0
PASS (0 FAILs)
```

`FAIL > 0`인 경우:

```text
Reviewed: 20 words / 48 questions | FAIL: 2
```

| Question ID | Cat (1–7) | Severity | Issue | Concrete Fix |
| --- | --- | --- | --- | --- |
| `wm:require:blank` | Cat 1 | FAIL | 오답 `offer` 대입도 문맥상 성립 | 문맥 의무 단서(`by law`) 보강 또는 `offer` 교체 |
| `wm:eventually:synonym` | Cat 4 | FAIL | `A4` 삽입절이 8단어로 10단어 기준 미달 | 삽입절을 10단어 이상으로 확장 및 해석 동기화 |

## 3. 수정 & 최소 재검증 원칙

1. `FAIL` 항목을 수정하고 `Cat 5` 신규 희귀어는 `scripts/validate_bank.mjs`의 `BANNED_JARGON`에 추가한 뒤 `validate_bank.mjs`를 재실행한다(`ERRORS=0 WARNINGS=0`).
2. 지문이나 보기를 새로 쓴 문항만 표적 재검수한다(단순 `syntaxNote`·`gloss` 1줄 동기화는 리뷰어 재호출 없이 종료).
