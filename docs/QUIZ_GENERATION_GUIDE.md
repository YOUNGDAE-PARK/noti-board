# 영어 단어 퀴즈 문제 생성 가이드 (v2)

`quiz.html`의 문제를 새로 만들거나 단어를 추가·검증할 때 따르는 **v2 표준 기준서**입니다.
이 문서만 보고도 고1~고3 수준의 **어휘 암기 + 속독속해 + 수능 구문 독해** 문항을 일관된 품질로 생성하고, 향후 **사용자 취약 분석**과 **오답 기반 유사 변형문제 출제**까지 확장할 수 있도록 원본 매핑·세트 편성·난이도·구문 매트릭스·스키마·배틀/오답 규칙·검증 절차를 정리했습니다.

> [!IMPORTANT]
> **v2 Clean-Slate 전환 기준**
> - 기존 `src/quiz/data.js`의 샘플 10단어와 v1 진행·오답 데이터는 **v2 구현 시 전량 삭제·교체**합니다(v1 레거시 ID 마이그레이션 없음).
> - 이 문서는 **앞으로 따를 v2 목표 스펙**을 주 기준으로 서술합니다. 현재 v1 코드베이스와의 차이 및 다음 단계 코드 변경 범위는 [8-4. v1 → v2 구현 델타](#8-4-v1--v2-구현-델타)에 정리되어 있습니다.

- 퀴즈 화면: `quiz.html` (`https://yunha-noti-board.pages.dev/quiz.html`)
- 문제 데이터: `src/quiz/data.js`
- 배틀 규칙(난이도별 제한 시간·시간 연장·점수): `src/quiz/battle.js`
- 카운트다운 타이머: `src/quiz/battleTimer.js`
- 진행 기록·세트 선택/순차 풀이: `src/quiz/quizStore.js`
- 오답 노트·사용자 분석 데이터: `src/quiz/lifetime.js`

---

## 1. 개요 및 학습 철학

이 퀴즈의 목표는 단순한 `단어 ↔ 1:1 한글 뜻` 암기가 아닙니다.

1. **어휘 + 속독속해 동시 훈련**: 1~3문장의 짧은 완결 지문을 제한 시간 안에 빠르게 읽어 핵심 단서·논리 전개를 파악하고 어휘를 추론합니다.
2. **수능 구문 오독 방지**: 도치·삽입·부분 부정·분사 수식 등 수능에서 오독을 유발하는 19개 핵심 구문(`A1`~`F2`)을 난이도에 맞게 지문에 자연스럽게 녹입니다.
3. **1일치 세트 기반 학습**: 두 권의 단어장을 **1일치 = 1세트**로 쪼개어 원하는 세트를 직접 고르거나, 선택하지 않으면 1일치부터 순차적으로 풀 수 있게 합니다.
4. **오답 자동 기록 + 사용자 관리 + 분석/유사문제 확장**: 틀리거나 시간 초과한 문제는 자동으로 오답 노트에 저장되고, 사용자가 리스트에서 직접 삭제할 수 있으며, 축적된 기록은 취약 영역 분석과 유사 변형문제 출제에 활용됩니다.

---

## 2. 원본 단어장 (Google Drive)과 1일치 세트(Set) 구성

### 2-1. 원본 단어장 2종

원본 어휘 파일은 모두 Google Drive에 저장되어 있습니다. 문제 생성 시 표제어·단원·뜻은 반드시 아래 Drive 원본을 기준으로 삼습니다. (저작권 보호를 위해 원본 `.xlsx` 파일은 Git 저장소에 커밋하지 않고, 작업 시 `gdrive readonly download`로 내려받아 참조합니다.)

| 항목 | 책 1: 능률 VOCA 어원편 (`nv`) | 책 2: Word Master 수능 2000 (`wm`) |
| --- | --- | --- |
| **Google Drive 파일명** | `능률VOCA_어원편_고등_2025개정_어휘리스트.xlsx` | `Word_Master_수능2000.xlsx` |
| **Drive File ID** | `1kQo7CUqU1fXoOdjVi8USieE537t1E9tH` | `1PFdxTuWNKuPrvjMCqhGOGZJZwwioJti5` |
| **기준 시트** | `어휘리스트` (3,001행)<br>보조 참조: `어휘리스트_의미축소` (간결한 `meaningShort`/보기 뜻 참고) | `Sheet1` (2,000행) |
| **열 구조** | `단원`, `유형`(`표` / `파`), `영단어`, `한글 뜻` | `단어장`, `Index`, `항목`, `단어`, `뜻` |
| **출제 대상 범위** | **`표`(표제어) 중심 출제** (`DAY 01~60` 1,474개 + 혼동 어휘 152개 = 1,626개)<br>**`파`(파생어, 1,375개)**는 `derivatives`·`forms`·어원 해설·오답/품사 함정 재료로 활용 | **전체 2,000 표제어** (`Day 01~50`, 각 40단어) |
| **전처리 주의사항** | 같은 책 내 중복 표제어 존재 (`DAY 01~60` 내부 4개: `active`, `social`, `literal`, `literate`; `DAY`↔혼동 어휘 67개 중복) → 단원 접미사로 ID 분리 | `단어` 열 끝에 공백이 포함된 경우가 많음(예: `'analyze '`) → **반드시 `trim()` 처리** (`내부 중복 0개`) |

> [!NOTE]
> 두 단어장의 `표` 표제어를 비교하면 **약 928개 단어가 겹칩니다**. 따라서 모든 단어·문항 ID는 반드시 `bookId`(`nv` / `wm`) 네임스페이스를 앞에 붙여 충돌을 원천 차단합니다.

### 2-2. 1일치 = 1세트 편성 기준

| 책 (`bookId`) | 세트 유형 | 세트 ID 규칙 | 포함 단원 | 세트 수 | 세트당 표제어 수 |
| --- | --- | --- | --- | --- | --- |
| 능률 VOCA 어원편 (`nv`) | 정규 세트 | `NV-D01` ~ `NV-D60` | `DAY 01` ~ `DAY 60` (1일치 = 1세트) | 60세트 | 약 23~29개 |
| 능률 VOCA 어원편 (`nv`) | 보너스(혼동 어휘) 세트 | `NV-B01` ~ `NV-B07` | 혼동 어휘 7개 단원 (각 1단원 = 1세트) | 7세트 | 18~24개 |
| Word Master 수능 2000 (`wm`) | 정규 세트 | `WM-D01` ~ `WM-D50` | `Day 01` ~ `Day 50` (1일치 = 1세트) | 50세트 | 40개 |

**능률 VOCA 어원편 보너스 세트 매핑 (`NV-B01` ~ `NV-B07`)**

| 세트 ID | 원본 `단원` 명칭 | 표제어 수 |
| --- | --- | --- |
| `NV-B01` | `접사에 따라 뜻이 달라지는 혼동 어휘 1` | 24개 |
| `NV-B02` | `접사에 따라 뜻이 달라지는 혼동 어휘 2` | 22개 |
| `NV-B03` | `접사에 따라 뜻이 달라지는 혼동 어휘 3` | 18개 |
| `NV-B04` | `-ly, -s가 붙어 뜻이 달라지는 혼동 어휘` | 24개 |
| `NV-B05` | `철자가 비슷한 혼동 어휘 1` | 22개 |
| `NV-B06` | `철자가 비슷한 혼동 어휘 2` | 21개 |
| `NV-B07` | `철자가 비슷한 혼동 어휘 3` | 21개 |

### 2-3. 세트 선택 & 미선택 시 순차 풀이 규칙

1. **직접 선택 풀이**: 사용자는 UI에서 **[단어장 선택 (`nv` / `wm`)] → [세트 선택 (`NV-D01` 등)]** 으로 원하는 1일치 세트를 골라 바로 학습할 수 있습니다.
2. **미선택 시 순차 풀이**: 세트를 별도로 지정하지 않으면, 현재 선택한 단어장의 첫 세트(`D01`)부터 `D01 → D02 → D03 → ...` 순서로 **순차 풀이**합니다.
   - 중단 후 재방문 시 직전에 풀던 세트와 문항 위치(`index`)를 자동 복원합니다.
   - 한 세트를 클리어하면 결과 화면에서 **다음 세트(`D02`) 이어서 풀기** 버튼을 기본 동작으로 제공합니다.
   - 능률 VOCA 어원편은 `NV-D01 ~ NV-D60` 완주 후 보너스 세트(`NV-B01 ~ NV-B07`)를 이어서 풀 수 있습니다.

---

## 3. 난이도(하·중·상)와 속독속해 지문 기준

모든 문항은 **고1~고3 수준** 안에서 `하(easy)` / `중(medium)` / `상(hard)` 3단계 난이도를 가지며, **지문 길이와 제한 시간이 난이도와 1:1로 연동**됩니다.

| 난이도 (`difficulty`) | 화면 표기 | 학년 수준 (`gradeLevel`) | 문장 수 (`sentenceCount`) | 권장 총 단어 수 (절대 상한) | 제한 시간 | 속독속해 목표 및 문체 기준 |
| --- | --- | --- | --- | --- | --- | --- |
| `easy` | **하** | 고1 (`G1`) | **1문장** | **12~22단어** (최대 25) | **30초** | 직독직해 가능한 단문, 명확한 목적어·부사구·콜로케이션 단서 |
| `medium` | **중** | 고2 (`G2`) | **1~2문장** | **22~36단어** (최대 40) | **35초** | 관계절·분사·연결어(`however`, `therefore`)로 문장 간 논리 흐름 파악 |
| `hard` | **상** | 고3/수능 (`G3`) | **2~3문장** | **36~52단어** (**절대 상한 55**) | **40초** | 학술·추상 소재의 미니 패러그래프, 재진술(paraphrasing)·논리 대조로 속독 추론 |

### 속독속해 지문 길이 이중 상한 규칙

1. **최대 3문장 상한**: 어떤 문제 유형·난이도에서도 지문은 **3문장을 초과할 수 없습니다** (`sentenceCount ∈ {1, 2, 3}`).
2. **총 단어 수 절대 상한 55단어**: 고3 문장은 1문장이 길어질 수 있으므로, **문장 수(≤3)와 총 단어 수(≤55)** 를 동시에 지킵니다.
   - 보기 4개 스캔 + 선택에 걸리는 시간(약 5~6초)을 제외하면, `hard` 기준 순수 독해 시간 약 34~35초 내에 구문 파악·단어 뜻 확인·판단까지 안정적으로 마칠 수 있는 분량입니다.
3. **유형별 문장 수 비중**:
   - `blank`(문장 빈칸): 문맥 추론이 핵심이므로 `medium`(1~2문장)·`hard`(2~3문장) 비중을 높게 배치합니다.
   - `synonym`(유의어·구문)·`antonym`(반의어): 밑줄 어휘 + 보기 4개 대조에 시간이 더 필요하므로 `1~2문장`을 기본으로 하고, `3문장`은 다의어 구분이나 구문 패러프레이징 문맥이 꼭 필요한 `hard` 문항에만 사용합니다.

### 지문 어휘 난이도 상한 (고3/수능 수준 초과 금지)

1. **고3/수능 수준 어휘 상한**: 문제의 지문(`sentence`)을 구성하는 모든 단어는 **고1~고3 교과서·EBS·수능 필수 어휘 수준**을 넘지 않아야 합니다.
2. **GRE·대학원·전문 분야 희귀어 금지**:
   - `amygdala`(편도체), `horologist`(시계 장인), `calipers`(캘리퍼스), `phoneticians`(음성학자), `subglacial`(빙하 하부의), `moraines`(빙퇴석), `polyps`(산호 폴립), `aphids`(진딧물) 같은 전문 용어나 희귀어는 사용하지 않습니다.
   - 대신 `brain region`, `watchmaker`, `measuring tool`, `speech researchers`, `under-ice`, `rock ridges`, `tiny sea creatures`, `plant insects`처럼 고등학생이 문맥으로 읽고 유추할 수 있는 자연스러운 표현으로 대체합니다.
3. **문장 내 단어 뜻 힌트(`src/quiz/glossary.js`)**:
   - 화면에서는 지문 속 어려운 단어를 클릭하거나 마우스를 올리면(호버) 한국어 뜻 툴팁이 표시됩니다.
   - 단, **정답을 풀기 전에는 밑줄 친 출제 대상(`{{ }}`)에는 툴팁을 붙이지 않아 스포일러를 방지**합니다.

---

## 4. 독해력 향상 구문 매트릭스 (`A1`~`F2`)

수능·모의고사에서 학생이 어휘를 알고도 문장 구조를 잘못 끊어 오답을 고르게 되는 **19개 핵심 구문 패턴**입니다. 문항 작성 시 지문 속에 아래 구문을 의도적으로 녹이고, 사용한 코드(`syntaxCodes`)를 문항 메타데이터에 기록합니다.

### 4-1. 19개 핵심 구문 기준표

| 코드 | 대분류 | 세부 구문 | 필수 패턴 / 키워드 | 에이전트 생성 포인트 (오독 유도) |
| --- | --- | --- | --- | --- |
| `A1` | 어순 변형 | 부정어·준부정어 도치 | `Never, Rarely, Hardly, Little, Not only + 조동사 + S + V` | 도치된 조동사 뒤에 동사원형을 멀리 배치해 본동사 파악을 방해 |
| `A2` | 어순 변형 | 보어·부사구 도치 | `전치사구 / 형용사 보어 + V + S` | 긴 명사구 주어를 문장 맨 뒤로 보내 주어 찾기를 어렵게 구성 |
| `A3` | 어순 변형 | `It ~ that` 강조구문 | `It is/was [강조대상] that ~` | 가주어-진주어 구문과 헷갈리게 긴 부사구나 전치사구를 강조 |
| `A4` | 어순 변형 | 삽입절 (이중 쉼표/대시) | `S, [관계절/분사구/동격], V` | 주어와 본동사 사이에 10단어 이상 삽입해 수일치와 뼈대 파악 방해 |
| `B1` | 논리 역전 | 대조 구문 | `A rather than B, A instead of B, not A but B` | 버려지는 정보(B)를 길고 구체적으로 써서 핵심(A)을 놓치게 유도 |
| `B2` | 논리 역전 | 원인·부분 부정 | `not A because B, not necessarily / always` | 전체 부정이 아닌 '원인 부정'이나 '부분 부정'으로 논리 방향 설정 |
| `B3` | 논리 역전 | 이중·관용 부정 | `cannot ~ without -ing, far from, anything but, never fail to` | `not` 없이 부정 의미를 띠거나, 부정이 겹쳐 강한 긍정이 되도록 구성 |
| `B4` | 논리 역전 | 비교급 관용 표현 | `not so much A as B, no more A than B, the 비교급, the 비교급` | 직역 시 의미가 꼬이는 비교 구문에 추상 명사(개념)를 대입 |
| `C1` | 후치 수식 | 과거분사(p.p.) vs 본동사 | `S + [p.p. 수식어구] + 본동사(V)` | 과거형과 형태가 같은 타동사의 p.p.를 써서 본동사로 착각하게 유도 |
| `C2` | 후치 수식 | 독립분사구문·부대상황 | `with + O + -ing/p.p., N + 분사, S + V` | 주절 주어와 다른 의미상 주어를 분사 앞에 배치해 주어 관계 혼동 유도 |
| `C3` | 후치 수식 | 전치사 + 관계대명사 | `in which, by which, to which + 완전한 절` | 선행사를 전치사 뒤에 넣어 해석해야 자연스러운 추상적 문맥 구성 |
| `C4` | 후치 수식 | 관계사 `what` vs 접속사 `that` | `what + 불완전절 / that + 완전절` | 명사절 주어가 길어지는 구조에서 두 절의 문장 성분 차이를 부각 |
| `D1` | 병렬 연결 | 원거리 병렬 구조 | `A, [긴 수식어], and B` | `and/or/but` 뒤의 동사나 준동사가 앞부분의 어느 요소와 연결되는지 모호하게 배치 |
| `D2` | 병렬 연결 | 상관접속사 짝짓기 | `either A or B, both A and B, not only A but also B` | A와 B를 긴 `to`부정사구나 `that`절로 맞춰 구조 파악 난이도 상향 |
| `E1` | 시제·가정 | 가정법 도치 | `Were S ~, Had S p.p. ~, Should S ~` | `If`를 생략해 의문문처럼 보이게 만들고 주절에 조동사 과거형 결합 |
| `E2` | 시제·가정 | 시제 대조 (통념 반박) | `used to / 과거시제 → now / 현재완료` | 과거의 통념을 제시한 뒤 시제 전환만으로 글쓴이의 반박(주제) 암시 |
| `E3` | 시제·가정 | 조동사 + `have p.p.` | `should / must / cannot + have p.p.` | 단순 과거 사실이 아닌 화자의 유감, 강한 추측, 부정 추측 뉘앙스 반영 |
| `F1` | 지칭 추론 | 절 전체를 받는 지시어 | `, which ~, This/That + 추상명사` | 앞 문장의 특정 단어가 아니라 문장 전체의 인과관계를 지칭하도록 구성 |
| `F2` | 지칭 추론 | 부정대명사 대조 | `one ~ the other, some ~ others` | 두 집단이나 개념을 대비시키며 지칭 대상이 엇갈리지 않게 문장 전개 |

### 4-2. 구문 적용 3원칙

1. **난이도별 배정 및 과밀 금지**:
   - `easy` (하 · 30초): **0~1개** (`B1` 단문, `D2` 단문, `E2`, `F2` 등 직관적인 패턴만 허용)
   - `medium` (중 · 35초): **1개** (`A3`, `A4`, `B1`, `B2`, `C1~C4`, `D1`, `D2`, `E2`, `E3`, `F1`, `F2`)
   - `hard` (상 · 40초): **1~2개** (전 코드 허용, 특히 `A1`, `A2`, `B3`, `B4`, `E1` 집중 배치. 2개를 조합해도 **3문장·55단어 상한**을 반드시 지킴)
2. **어휘 문제의 본질 유지 (문법 문제화 금지)**:
   - `what` vs `that` 고르기 같은 순수 어법 문제를 내지 않습니다.
   - 대신 **구문을 오독하면 반대 방향의 어휘나 표면 단어(`syntax-trap`)를 고르게 되도록** 구문과 어휘 보기를 맞물리게 설계합니다.
3. **세트 내 구문 분산**:
   - 1일치 세트 안에 특정 구문(`C1`, `A4` 등)만 편중되지 않도록 `A~F` 6개 대분류를 고르게 섞습니다.

---

## 5. 퀴즈 유형별 출제 기준

### 5-1. 문장 빈칸 (`blank`)

**지문**
- 난이도 기준(1~3문장, 12~55단어)을 따르는 자연스러운 고1~고3 모의고사 문체.
- 빈칸은 지문 전체에 **정확히 한 곳**, `___`(밑줄 3개)로 표시합니다.
- 빈칸은 주로 **동사·핵심 명사·형용사/부사 자리**에 둡니다(기능어인 전치사·관사·접속사 빈칸 금지).
- 고유명사·브랜드명·단순 숫자 암기에 의존하는 문맥은 피합니다.

**보기(4지선다)**
- 정답은 표제어 `word` **원형 그대로** 들어갈 수 있게 문장을 구성합니다(시제·수 변형 금지).
- 오답 3개는 **정답과 같은 품사**로 맞추고, 문맥·구문 단서로 명확히 배제되어야 합니다.
- 각 보기에는 `gloss`(한국어 뜻)와 `distractorType`(정답은 `null`, 오답은 함정 유형)을 반드시 기록합니다.

**해설**
- `translation`: 빈칸을 채운 완전한 지문의 자연스러운 한국어 해석.
- `syntaxNote`: 적용된 `syntaxCodes`가 있다면 문장 구조 끊어 읽기 핵심을 한 줄로 설명.
- `tip`: 콜로케이션, 문법 패턴, 어원 또는 혼동어 구분 포인트 한 줄.

### 5-2. 유의어·구문 찾기 (`synonym`)

단순 1:1 동의어뿐 아니라 **수능형 구문·표현 패러프레이징(paraphrasing)** 까지 다룹니다.

**지문 & 대상 표시**
- 밑줄 대상 단어 또는 구문을 `{{ }}`로 감쌉니다.
  - 단어형 (`targetKind: 'word'`): `She has {{donated}} more than half of her salary...`
  - 구문형 (`targetKind: 'phrase'`): `The team worked hard to {{make progress}} on the project...`
- 대상은 문장에서 **실제로 쓰인 형태**(시제·수·관용 구문) 그대로 감쌉니다.

**정답 기준 — "문장에 그대로 대입해도 자연스러운가"**
- 정답은 밑줄 친 말과 **같은 품사·문법적 기능·시제/수**를 갖추고, 그 문장에 대입해도 의미와 호응이 자연스러워야 합니다.
  - 단어형 예: `{{analyzed}}` → `examined` (O) / `examine` (X, 시제 불일치)
  - 구문형 예: `{{make progress}}` → `make headway` (O) / `headway` (X, 품사·구조 불일치)

**오답 구성(변별력)**
- 같은 품사·형태의 보기 3개를 배치하되, 아래 함정 유형 중 최소 2가지를 섞습니다.
  1. `antonym`: 의미가 반대인 말
  2. `confusable`: 소리·철자·어원이 비슷한 혼동어(`progress` vs `process`, `receipt` vs `recipe`)
  3. `syntax-trap`: 지문 속 버려지는 정보(`B1`의 B)나 수식어를 잘못 읽었을 때 그럴듯해 보이는 함정
  4. `context-mismatch`: 품사는 같으나 문맥 논리와 어긋나는 단어/구문

### 5-3. 반의어 찾기 (`antonym`)

**가장 중요한 원칙 — 억지 반의어 금지**
- **의미상 자연스러운 반대 관계가 성립하는 단어만** 출제합니다.
- 깔끔한 반의어가 없는 단어(`receipt`, `curriculum`, `literature` 등)는 **`antonym` 블록 자체를 생략**합니다.
- 다의어는 **지문 속에서 쓰인 특정 의미**를 먼저 확정하고, 그 의미의 반의어를 출제합니다.

**보기 구성**
- 정답 1개: 문맥 속 의미의 진짜 반의어 (`distractorType: null`).
- 오답 3개: **1개 이상은 유의어(`near-synonym`)** 를 섞어 "아무 반대 느낌"이 아니라 **의미 방향**을 정확히 판별하게 합니다. 나머지는 `confusable`, `context-mismatch`, `syntax-trap` 중 선택합니다.

### 5-4. 능률 VOCA 어원편 특화 출제 원칙

1. **자연스러운 지문 우선**: 어원 설명을 지문 안에 억지로 넣지 않고, 지문은 수능·모의고사 문체로 자연스럽게 씁니다.
2. **어원·파생어 메타데이터 결합**: `etymology`(`root`, `breakdown`, `note`)와 원본의 `파`(파생어) 목록을 `derivatives`에 기록합니다.
3. **오답·해설에 어원 활용**: 같은 어근이나 접두사를 공유해 헷갈리기 쉬운 단어(`progress` vs `regress` / `proceed` / `congress`)를 `confusable`·`antonym` 보기와 `tip`에 반영해 어원 학습 효과를 극대화합니다.

### 5-5. 4지선다 공통 규칙

- 모든 문항의 `options`는 **정확히 4개**이며 `text`는 서로 중복되지 않아야 합니다.
- `answer`는 `options` 중 `distractorType === null`인 항목의 `text`와 **글자 단위로 일치**해야 합니다.
- 보기 순서는 코드(`shuffleOptions(question)`)가 문항 `id` 기반 고정 시드로 섞으므로 **정답 위치를 손으로 배치하지 않습니다**.
- 모든 보기에 `gloss`와 `distractorType`을 빠짐없이 작성합니다.

---

## 6. 배틀 · 타이머 · 시간 연장(+10초) 규칙

`src/quiz/battle.js`의 `BATTLE_RULES`가 단일 기준입니다.

### 6-1. 난이도별 제한 시간

| 난이도 (`difficulty`) | 제한 시간 | 비고 |
| --- | --- | --- |
| `easy` (하) | **30초** | 고1 수준 1문장 직독직해 |
| `medium` (중) | **35초** | 고2 수준 1~2문장 + 구문 1개 |
| `hard` (상) | **40초** | 고3 수준 2~3문장 + 고난도 구문 1~2개 |
| 미지정 (`fallbackTimeLimit`) | **35초** | 기본 fallback |

- 마지막 **5초(`warningSeconds: 5`)** 구간에서 타이머 경고 강조가 작동합니다.

### 6-2. 시간 연장 (+10초) 규칙

지문이 길거나 구문 분석에 시간이 더 필요한 문항을 위한 전략적 안전장치입니다.

| 항목 | 규칙 값 | 세부 동작 |
| --- | --- | --- |
| 1회 연장 시간 (`extensionSeconds`) | **+10초** | 누르는 즉시 남은 시간(`remainingMs`)과 총 기준 시간에 10초를 가산 |
| 세트당 최대 허용 (`maxExtensionsPerSet`) | **3회** | **1일치 세트당 최대 3회**까지만 사용 가능 (`연장 3/3` 표시) |
| 문항당 최대 허용 (`maxExtensionsPerQuestion`) | **1회** | 한 문제에 연장 3회를 몰아쓰지 못하도록 문항당 1회로 제한 |
| 사용 가능 시점 | 타이머 진행 중일 때만 | 이미 답을 선택했거나, 시간 초과되었거나, 남은 연장이 0회이면 버튼 비활성 |
| 초기화 및 복원 | 세트 단위 관리 | 새 세트 시작·세트 재시작 시 3회로 초기화, 새로고침 시 `battle_run`에서 남은 횟수 복원 |
| 점수 반영 | **스피드 보너스 제외** | 연장 사용한 문항을 맞히면 **기본 100점 × 콤보 배율**은 지급하되, 빠른 정답 보너스(`speedBonus`)는 `0` 처리 |

### 6-3. 집중력(HP) · 콤보 · 스코어

- **집중력(HP)**: 100에서 시작, 오답·시간 초과 1회당 `−20`(5회 누적 시 `GAME OVER`, 이후 집중력 회복 이어하기 가능).
- **정답 점수**: `Math.round((100 + (연장 시 0 : 100 * timeRatio)) * comboMultiplier)`
- **콤보 배율**: `×1.0`에서 시작해 연속 정답당 `+0.2`, 최대 `×3.0`.

---

## 7. 확장 가능한 v2 데이터 스키마 · ID 규칙 · 오답 노트

### 7-1. ID 명명 규칙 (충돌 방지 및 변형문제 확장)

| 대상 | 형식 | 예시 | 규칙 설명 |
| --- | --- | --- | --- |
| 단어 ID (`wordId`) | `${bookId}:${slug}` | `nv:progress`, `wm:analyze` | 소문자 영문/하이픈만 사용. 같은 책 내 중복 표제어(능률 `DAY` 중복 4개, 혼동 어휘 67개)는 단원 접미사 부여 (`nv:social-d25`, `nv:social-b02`) |
| 기본 문항 ID (`questionId`) | `${wordId}:${typeId}` | `nv:progress:blank`, `wm:analyze:synonym` | `typeId`는 `blank \| synonym \| antonym` |
| 유사 변형문제 ID | `${wordId}:${typeId}:v${n}` | `nv:progress:blank:v2` | 향후 오답 기반 유사문제 추가 시 `:v2`, `:v3`... 확장 (`source: 'variant'`, `variantOf`로 원본 연결) |

- **배포된 `questionId` 불변 원칙**: v2 배포 이후 이미 사용된 `questionId`는 임의로 변경하지 않습니다(문장·보기 수정은 동일 ID 내부에서 수행).

### 7-2. JavaScript 데이터 스키마 (`src/quiz/data.js`)

**단어 원본 (`QUIZ_WORDS[n]`)**

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `id` | string | 필수 | `${bookId}:${slug}` (중복 시 단원 접미사 포함) |
| `bookId` | `'nv' \| 'wm'` | 필수 | 단어장 구분 (`nv`: 능률 VOCA 어원편, `wm`: Word Master) |
| `setId` | string | 필수 | 1일치 세트 ID (`NV-D01`~`NV-D60`, `NV-B01`~`NV-B07`, `WM-D01`~`WM-D50`) |
| `day` | string | 필수 | 원본 표기 (`DAY 01`, `Day 05`, 혼동 어휘 단원명 등) |
| `word` | string | 필수 | 표제어 (앞뒤 공백 `trim` 완료) |
| `meaning` | string | 필수 | 원본 한국어 뜻 |
| `meaningShort` | string | 선택 | 능률 `어휘리스트_의미축소` 기준 간략 뜻 |
| `pos` | string | 필수 | `'동사' \| '명사' \| '형용사' \| '부사'` |
| `forms` | string | 필수 | 변화형 (해당 없으면 `'-'`) |
| `etymology` | object | 권장(`nv`) | `{ root, breakdown, note }` — 어원 해설 및 어근별 취약 분석 키 |
| `derivatives` | string[] | 선택 | 원본 `파` 파생어 목록 |
| `related` | object | 필수 | `{ synonyms: string[], antonyms: string[], confusables?: string[] }` |
| `tags` | string[] | 필수 | 분석·유사문제 필터 태그 (예: `['root:gress', 'pos:noun-verb', 'topic:society']`) |
| `blank` / `synonym` / `antonym` | object | `blank`·`synonym` 필수, `antonym` 조건부 | 유형별 문항 원본 (아래 표 참고) |
| `variants` | array | 선택 | 오답 기반 유사 변형문제 배열 (`source: 'variant'`, `variantOf` 포함) |

**유형별 문항 원본 (`blank` / `synonym` / `antonym` 및 `variants[i]`)**

| 필드 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `type` | `'blank' \| 'synonym' \| 'antonym'` | `variants`만 필수 | 기본 객체에서는 키 이름이 곧 유형이며, `variants` 항목에서는 명시 |
| `variantIndex` | number | `variants`만 필수 | 변형 번호 (`2`, `3`, ... → `:v2`, `:v3`) |
| `source` | `'core' \| 'variant'` | 선택(기본 `'core'`) | 기본 세트 문항인지 오답 기반 유사 변형문제인지 구분 |
| `variantOf` | string \| null | 선택(기본 `null`) | 유사 변형문제일 때 원본 `questionId` |
| `difficulty` | `'easy' \| 'medium' \| 'hard'` | 필수 | 제한 시간(30 / 35 / 40초) 결정 기준 |
| `gradeLevel` | `'G1' \| 'G2' \| 'G3'` | 필수 | 고1~고3 목표 수준 |
| `sentenceCount` | `1 \| 2 \| 3` | 필수 | 실제 지문 문장 수 (최대 3) |
| `targetKind` | `'word' \| 'phrase'` | 필수 | 정답·밑줄 대상이 단일 단어인지 구문인지 구분 |
| `clueType` | string | 필수 | `'cause-effect' \| 'contrast' \| 'example' \| 'restatement' \| 'collocation' \| 'etymology'` |
| `syntaxCodes` | string[] | 필수 | 적용된 구문 코드 (`'A1'`~`'F2'` 중 0~2개, 없으면 `[]`) |
| `syntaxNote` | string | 조건부(`syntaxCodes` 있을 때 필수) | 구문 끊어 읽기·오독 주의 포인트 한 줄 |
| `sentence` | string | 필수 | 빈칸은 `___`, 유의어·반의어는 `{{대상}}` (1~3문장, ≤55단어) |
| `translation` | string | 필수 | 자연스러운 한국어 해석 |
| `answer` | string | 필수 | 정답 보기의 `text`와 정확히 일치 |
| `options` | array(4) | 필수 | `{ text, gloss, distractorType }` 4개 |
| `tip` | string | 필수 | 어휘·어원·콜로케이션 한 줄 포인트 |

**`distractorType` 표준 열거값 (오답 함정 분류)**

| 값 | 의미 | 활용 예시 |
| --- | --- | --- |
| `null` | 정답 보기 | 정답 1개에만 부여 |
| `'antonym'` | 반대 의미 함정 | 논리 방향(`B1~B3`)을 놓쳤을 때 고르는 반의어 |
| `'confusable'` | 철자·소리·어원 혼동어 | `progress` vs `process`, `receipt` vs `recipe` |
| `'pos-trap'` | 품사·시제·수 호응 함정 | 형태가 어색하거나 문법 자리와 맞지 않는 보기 |
| `'context-mismatch'` | 문맥 불일치 | 품사는 맞으나 지문 주제·단서와 어긋나는 보기 |
| `'near-synonym'` | 유의어 방향 함정 | 반의어(`antonym`) 문항에 섞는 유의어 오답 |
| `'syntax-trap'` | 구문 오독 유도 오답 | `B1`(버려지는 B), `C1`(p.p. 오독) 등에서 오독 시 유인되는 보기 |

**화면용 문항 (`QUIZ_QUESTIONS[n]`, `buildQuestion()` 생성)**

`buildQuestion()`은 원본 단어와 유형별 payload를 합치면서 지문의 단어 수 `wordCount`(빈칸 `___`를 정답 단어로 채운 기준, 영문 토큰 수)를 자동 계산해 포함합니다. 이 `wordCount`는 향후 속독 속도(WPM) 분석에 쓰입니다.

### 7-3. 저장 키 & 오답 노트(자동 저장 · 사용자 삭제 · 분석/유사문제) 스키마

**localStorage 저장 키 (v2)**

| 키 | 역할 | 초기화 동작 |
| --- | --- | --- |
| `yunha_english_quiz_v3` | 현재 책(`bookId`)·세트(`setId`)·모드·진행 위치(`index`)·답변 기록 | "세트 다시 풀기" / "기록 지우고 새 배틀" 시 해당 덱 기록만 초기화 |
| `yunha_english_quiz_battle_v2` | 개인 최고 점수·최대 콤보·최고 정답률 | 더 좋은 기록만 갱신 |
| `yunha_english_quiz_battle_run_v2` | 진행 중인 판(HP·점수·콤보·**남은 시간 연장 횟수 `extensionsLeft`**) | 새 판·새 세트 시작 시 덮어씀 |
| `yunha_english_quiz_wrong_notes_v2` | **오답 노트 + 사용자 취약 분석 로그 (`schemaVersion: 2`)** | 일반 배틀 초기화로 지워지지 않음. **사용자가 오답 리스트에서 직접 삭제 가능** |

**오답 노트 저장 · 삭제 · 분석 확장 구조 (`yunha_english_quiz_wrong_notes_v2`)**

```json
{
  "schemaVersion": 2,
  "notes": {
    "nv:progress:blank": {
      "bookId": "nv",
      "setId": "NV-D01",
      "wordId": "nv:progress",
      "type": "blank",
      "difficulty": "hard",
      "clueType": "contrast",
      "syntaxCodes": ["C1", "F1"],
      "tags": ["root:gress", "pos:noun"],
      "wrongCount": 2,
      "timeoutCount": 1,
      "extensionUsedCount": 1,
      "lastWrongAt": 1796540000000,
      "status": "active",
      "dismissedAt": null,
      "recentChoices": [
        { "chosenText": "profit", "distractorType": "syntax-trap", "timedOut": false, "at": 1796539000000 }
      ]
    }
  },
  "errorLog": [
    {
      "eventId": "evt_1796539000000_1",
      "questionId": "nv:progress:blank",
      "variantOf": null,
      "bookId": "nv",
      "setId": "NV-D01",
      "type": "blank",
      "difficulty": "hard",
      "syntaxCodes": ["C1", "F1"],
      "clueType": "contrast",
      "chosenText": "profit",
      "chosenDistractorType": "syntax-trap",
      "timedOut": false,
      "extended": true,
      "elapsedMs": 28400,
      "timeLimitSec": 35,
      "wordCount": 45,
      "at": 1796539000000
    }
  ]
}
```

**오답 노트 운영 및 확장 규칙**

1. **자동 저장**: 보기를 틀리거나 시간이 초과되면 `notes[questionId]`가 자동 생성/갱신(`status: 'active'`, `wrongCount + 1`)되고 `errorLog`에 1건이 추가됩니다. 이미 `dismissed`였던 문항을 다시 틀리면 `status`를 `'active'`로 되살립니다.
2. **사용자 직접 삭제 (소프트 삭제 기본)**:
   - 오답 리스트 UI에서 사용자가 **개별 삭제** 또는 **선택 삭제** 버튼을 누르면 `status = 'dismissed'`, `dismissedAt = Date.now()`로 갱신합니다.
   - `dismissed` 문항은 화면의 오답 리스트와 `오답풀기 (N)` 카운트에서 **즉시 제외**됩니다.
   - 반면 `errorLog`와 메타데이터는 남겨 두어, 향후 **사용자 학습 분석 리포트**가 왜곡되지 않게 합니다(완전 삭제가 필요할 때를 위해 별도의 "분석 이력 포함 전체 삭제" 확인 옵션 제공).
   - 오답풀기 모드에서 문제를 맞혀도 **자동 삭제하지 않으며**, 사용자가 리스트에서 직접 삭제 여부를 결정합니다.
3. **향후 분석 & 유사 변형문제 활용**:
   - **사용자 분석**: `errorLog` + `notes`를 집계해 ① 취약 단어장·세트, ② 취약 어근(`root:*`), ③ 취약 구문(`A1`~`F2`별 오답률·시간 초과율), ④ 주로 속는 함정 유형(`distractorType`), ⑤ 난이도별 평균 속독 속도(`wordCount / (elapsedMs / 60000)` WPM)를 산출합니다.
   - **유사 변형문제 생성**: 오답 노트 JSON을 내보내어 AI 생성 프롬프트나 Google Sheets에 연결하면, 사용자가 틀린 `wordId`에 **실패한 `syntaxCodes`·`distractorType`·`clueType`** 을 결합한 `:v2` 변형문제를 자동 생성·연결(`variantOf`)할 수 있습니다.

---

## 8. 신규 세트 확장 절차 · v2 실전 예시 · 실수 예방 & 구현 델타

### 8-1. 신규 단어·세트 확장 체크리스트

- [ ] **1. Google Drive 원본 확인**: `gdrive readonly download`로 최신 `.xlsx`를 내려받아 `단원(Day)`·`유형(표/파)`·`단어(trim)`·`뜻`을 확인한다.
- [ ] **2. 세트 & ID 결정**: 책(`nv` / `wm`)과 1일치 `setId`(`NV-D01`, `WM-D05` 등)를 확인하고, 중복 표제어 여부를 점검해 `id`(`${bookId}:${slug}`)를 확정한다.
- [ ] **3. 메타데이터 작성**: `pos`, `forms`, `related`를 채우고, 능률 VOCA 어원편은 `etymology`·`derivatives`·`tags`를 반드시 기입한다.
- [ ] **4. 난이도·구문 배분 설계**: `blank`·`synonym`·(`antonym`) 문항의 `difficulty`(`easy`/`medium`/`hard`)를 고르게 나누고, 세트 전체에 `A~F` 구문(`syntaxCodes`)이 편중 없이 분산되게 계획한다.
- [ ] **5. 속독속해 지문 작성**: **최대 3문장**, **총 단어 수 ≤55단어**(`easy` 12~22 / `medium` 22~36 / `hard` 36~52)를 지키며, 구문 오독 유도 포인트와 `clueType`을 맞물리게 작성한다.
- [ ] **6. 보기 4개 & 함정 태깅**: `options` 4개 모두 `gloss`와 `distractorType`을 달고, `answer`가 `distractorType === null`인 보기 `text`와 글자 단위로 일치하는지 대조한다.
- [ ] **7. `antonym` 생략 판단**: 자연스러운 반의어가 없으면 `antonym` 블록을 통째로 생략한다(억지 반의어 금지).
- [ ] **8. 자동 검증 실행**: 지문 문장 수(≤3), 단어 수 범위, `syntaxCodes` 유효성, 보기 4개·중복 없음·`answer` 일치를 검증 스크립트 및 `quiz.html?selftest=1`로 확인한다.

### 8-2. v2 실전 예시 (2권 단어장)

아래 두 예시는 `QUIZ_WORDS`에 들어가는 실제 v2 객체 형식입니다.

```js
// 예시 1) 능률 VOCA 어원편 — DAY 01 (NV-D01)
{
  id: 'nv:progress',
  bookId: 'nv',
  setId: 'NV-D01',
  day: 'DAY 01',
  word: 'progress',
  meaning: '진보, 발전; 진전, 진행; 전진; 진보하다, 발전하다; 전진하다',
  meaningShort: '진보, 발전; 진전; 발전하다',
  pos: '명사',
  forms: 'progress - progressed - progressed',
  etymology: {
    root: 'gress',
    breakdown: 'pro-(앞으로) + gress(가다)',
    note: '앞으로 계속 나아가는 이미지에서 진보·진전이라는 뜻이 나왔습니다.',
  },
  derivatives: ['progressive', 'progression'],
  related: {
    synonyms: ['advance', 'development', 'make headway'],
    antonyms: ['regress', 'decline'],
    confusables: ['process', 'proceed', 'congress'],
  },
  tags: ['root:gress', 'pos:noun-verb', 'topic:society'],
  blank: {
    difficulty: 'hard',
    gradeLevel: 'G3',
    sentenceCount: 3,
    targetKind: 'word',
    clueType: 'contrast',
    syntaxCodes: ['C1', 'F1'],
    syntaxNote:
      '[C1] designed to boost ~는 policies를 수식하는 과거분사(본동사는 fail) / [F1] , which는 앞 절 전체(진전이 더딘 현상)를 지칭',
    sentence:
      'Economic policies designed to boost short-term profits often fail to address structural inequality. As a result, genuine social ___ remains slower than expected, which frustrates citizens seeking lasting reform. Only consistent investment in education and fair labor rules can turn temporary growth into shared advancement.',
    translation:
      '단기 이익을 끌어올리도록 설계된 경제 정책은 종종 구조적 불평등을 해결하지 못한다. 그 결과 진정한 사회적 진보는 기대보다 더디게 유지되며, 이는 지속적인 개혁을 바라는 시민들을 좌절시킨다. 교육과 공정한 노동 규칙에 대한 꾸준한 투자만이 일시적 성장을 모두가 나누는 발전으로 바꿀 수 있다.',
    answer: 'progress',
    options: [
      { text: 'progress', gloss: '진보, 발전, 진전', distractorType: null },
      { text: 'regress', gloss: '퇴보, 후퇴', distractorType: 'antonym' },
      { text: 'process', gloss: '과정, 절차', distractorType: 'confusable' },
      { text: 'profit', gloss: '이익, 수익', distractorType: 'syntax-trap' },
    ],
    tip: 'pro-(앞으로) + gress(가다) = 앞으로 나아감. 철자가 비슷한 process(과정)와 구분하세요.',
  },
  synonym: {
    difficulty: 'medium',
    gradeLevel: 'G2',
    sentenceCount: 2,
    targetKind: 'phrase',
    clueType: 'restatement',
    syntaxCodes: ['B1'],
    syntaxNote:
      '[B1] A rather than B: 두 번의 실패 뒤 포기하는 것(B)이 아니라 프로젝트 진전(A)에 집중했다는 대조 구조',
    sentence:
      'The research team worked hard to {{make progress}} on the battery project rather than abandoning the experiment after two early failures. Within six months, their steady adjustments finally produced measurable results.',
    translation:
      '연구팀은 초반의 두 차례 실패 뒤에 실험을 포기하기보다 배터리 프로젝트에서 진전을 이루기 위해 애썼다. 6개월 만에 그들의 꾸준한 조정이 마침내 측정 가능한 결과를 냈다.',
    answer: 'make headway',
    options: [
      { text: 'make headway', gloss: '진전을 이루다, 나아가다', distractorType: null },
      { text: 'give up', gloss: '포기하다', distractorType: 'syntax-trap' },
      { text: 'fall behind', gloss: '뒤처지다', distractorType: 'antonym' },
      { text: 'take over', gloss: '인계받다, 장악하다', distractorType: 'context-mismatch' },
    ],
    tip: 'make progress ≈ make headway: 목표를 향해 앞으로 나아가다(구문 패러프레이징).',
  },
  antonym: {
    difficulty: 'easy',
    gradeLevel: 'G1',
    sentenceCount: 1,
    targetKind: 'word',
    clueType: 'contrast',
    syntaxCodes: ['E2'],
    syntaxNote: '[E2] used to(과거의 성장)와 now(현재의 쇠퇴)의 시제 대조로 반대 흐름을 제시',
    sentence:
      'Although the town used to {{progress}} rapidly in manufacturing, its economy now faces steady decline.',
    translation:
      '그 도시는 과거에 제조업에서 빠르게 발전하곤 했지만, 지금은 경제가 꾸준한 쇠퇴를 겪고 있다.',
    answer: 'regress',
    options: [
      { text: 'regress', gloss: '퇴보하다, 후퇴하다', distractorType: null },
      { text: 'advance', gloss: '전진하다, 발전하다', distractorType: 'near-synonym' },
      { text: 'proceed', gloss: '계속 진행하다', distractorType: 'confusable' },
      { text: 'develop', gloss: '발달하다', distractorType: 'context-mismatch' },
    ],
    tip: 'pro-(앞으로) ↔ re-(뒤로): progress(진보하다)의 반대는 regress(퇴보하다)입니다.',
  },
}
```

```js
// 예시 2) Word Master 수능 2000 — Day 05 (WM-D05)
{
  id: 'wm:analyze',
  bookId: 'wm',
  setId: 'WM-D05',
  day: 'Day 05',
  word: 'analyze',
  meaning: '분석하다',
  pos: '동사',
  forms: 'analyze - analyzed - analyzed',
  related: {
    synonyms: ['examine', 'inspect', 'evaluate'],
    antonyms: ['overlook', 'ignore'],
    confusables: ['assemble', 'announce'],
  },
  tags: ['pos:verb', 'topic:data-research'],
  blank: {
    difficulty: 'medium',
    gradeLevel: 'G2',
    sentenceCount: 2,
    targetKind: 'word',
    clueType: 'cause-effect',
    syntaxCodes: ['C1'],
    syntaxNote:
      '[C1] gathered from ~는 Data를 수식하는 과거분사구이며 첫 문장의 본동사는 reveal입니다.',
    sentence:
      'Data gathered from thousands of daily commuters often reveal hidden patterns in urban traffic. Before approving a new subway line, city planners must carefully ___ those records to prevent costly mistakes.',
    translation:
      '수천 명의 일일 통근자에게서 수집된 데이터는 도시 교통의 숨은 패턴을 자주 드러낸다. 새 지하철 노선을 승인하기 전에 도시 계획가들은 값비싼 실수를 막기 위해 그 기록들을 신중히 분석해야 한다.',
    answer: 'analyze',
    options: [
      { text: 'analyze', gloss: '분석하다', distractorType: null },
      { text: 'ignore', gloss: '무시하다', distractorType: 'antonym' },
      { text: 'assemble', gloss: '조립하다, 모으다', distractorType: 'confusable' },
      { text: 'postpone', gloss: '연기하다', distractorType: 'context-mismatch' },
    ],
    tip: 'analyze + data/records: 자료를 세밀하게 뜯어보고 원인과 패턴을 파악하다.',
  },
  synonym: {
    difficulty: 'hard',
    gradeLevel: 'G3',
    sentenceCount: 3,
    targetKind: 'word',
    clueType: 'contrast',
    syntaxCodes: ['A1', 'B2'],
    syntaxNote:
      '[A1] Never before + had + S + analyzed 부정어 도치 / [B2] not because A, but because B로 실패 원인의 대조를 명확히 구분',
    sentence:
      'Never before had the committee {{analyzed}} public spending with such strict standards. Their audit showed that the budget failed not because revenue fell, but because oversight was weak. Every department now expects a thorough review next quarter.',
    translation:
      '위원회가 이토록 엄격한 기준으로 공공 지출을 분석한 적은 전례가 없었다. 감사 결과, 예산 실패는 세입이 줄어서가 아니라 감독이 허술했기 때문임이 드러났다. 이제 모든 부서는 다음 분기에 철저한 검토를 예상하고 있다.',
    answer: 'examined',
    options: [
      { text: 'examined', gloss: '면밀히 조사했다', distractorType: null },
      { text: 'overlooked', gloss: '간과했다, 못 보고 넘겼다', distractorType: 'antonym' },
      { text: 'announced', gloss: '발표했다', distractorType: 'context-mismatch' },
      { text: 'reduced', gloss: '줄였다', distractorType: 'syntax-trap' },
    ],
    tip: 'analyze ≈ examine ≈ inspect: 세부 근거를 따져 면밀히 조사하다.',
  },
  antonym: {
    difficulty: 'easy',
    gradeLevel: 'G1',
    sentenceCount: 1,
    targetKind: 'word',
    clueType: 'contrast',
    syntaxCodes: ['F2'],
    syntaxNote: '[F2] Some ~, while others ~로 꼼꼼히 따지는 쪽과 그냥 넘기는 쪽을 대비',
    sentence:
      'Some critics carefully {{analyze}} every detail of a film, while others simply enjoy the story.',
    translation:
      '어떤 비평가들은 영화의 모든 세부 요소를 신중히 분석하는 반면, 다른 이들은 그저 이야기를 즐긴다.',
    answer: 'overlook',
    options: [
      { text: 'overlook', gloss: '간과하다, 대충 넘기다', distractorType: null },
      { text: 'inspect', gloss: '점검하다', distractorType: 'near-synonym' },
      { text: 'examine', gloss: '조사하다', distractorType: 'near-synonym' },
      { text: 'memorize', gloss: '암기하다', distractorType: 'context-mismatch' },
    ],
    tip: '세부까지 뜯어보는 analyze의 반대는 보지 않고 그냥 지나치는 overlook입니다.',
  },
}
```

### 8-3. 자주 하는 실수 예방표

| 실수 | 결과 | 예방 |
| --- | --- | --- |
| 지문 4문장 이상 또는 55단어 초과 | 30~40초 내 속독 불가, 찍기 문제로 변질 | 문장 수(≤3) AND 총 단어 수(≤55) 이중 검사 |
| 고3 수준 초과 전문용어·희귀어 사용 | 어휘·구문 추론이 아닌 배경지식 장벽 유발 | GRE·전문 학술어를 고1~고3 수준 표현으로 치환 |
| `syntaxCodes`만 달고 구문을 안 넣음 / 문법 문제화 | 구문 통계 왜곡 또는 어휘 학습 본질 훼손 | 구문 오독 시 특정 오답(`syntax-trap` 등)에 걸리게 설계 |
| `bookId` 없이 단어 ID 생성 | 능률↔Word Master 중복 928단어·내부 중복 충돌 | `${bookId}:${slug}` + 중복 시 단원 접미사 필수 |
| Word Master `단어` 끝 공백 미제거 | 보기/정답 문자열 불일치 및 표시 깨짐 | 원본 추출 시 무조건 `.trim()` |
| `answer`와 보기 `text` 불일치 | 페이지 로드 시 예외 발생 | 4개 보기 중 `distractorType === null` 항목과 1:1 대조 |
| `distractorType` 누락 | 향후 오답 함정 유형 분석 불가능 | 정답은 `null`, 오답 3개는 표준 열거값 필수 기입 |
| 억지 반의어 작성 | 학습자가 정답 논리에 의문을 가짐 | 자연스러운 반의어가 없으면 `antonym` 블록 생략 |
| `{단어}` 한 겹 표시 | 화면에서 밑줄 강조가 깨짐 | 반드시 `{{단어 또는 구문}}` 두 겹 사용 |

### 8-4. v1 → v2 구현 델타 (다음 코드 개발 단계 참고)

이 가이드의 스펙을 실제 앱 코드에 반영할 때 변경해야 하는 파일별 작업 범위입니다.

| 파일 | 현재 v1 상태 | v2 목표 변경 내용 |
| --- | --- | --- |
| `src/quiz/data.js` | Word Master 샘플 10단어, `QUIZ_TYPES` 3종, 단일 `QUIZ_QUESTIONS` | 기존 샘플 10단어 **전량 삭제**. `QUIZ_BOOKS`(`nv`, `wm`)·`QUIZ_SETS`(1일치 세트 목록) 메타데이터 추가, v2 스키마 검증(`sentenceCount <= 3`, `wordCount` 계산), 책/세트별 덱 빌드 및 `variants` 확장 지원 |
| `src/quiz/battle.js` | 유형별 제한 시간(`blank: 20, synonym: 18, antonym: 15`) | **난이도별 제한 시간(`easy: 30, medium: 35, hard: 40`)** 전환, **시간 연장 규칙(`+10초`, 세트당 3회·문항당 1회, 연장 시 `speedBonus: 0`)** 추가, `battle_run` v2에 `extensionsLeft` 저장·복원 |
| `src/quiz/battleTimer.js` | `start(seconds)`, `pause()`, `resume()`, `stop()` | 진행 중인 타이머에 **`extend(extraSeconds = 10)`** 메서드 추가(남은 시간 및 표시 기준 시간 가산) |
| `src/quiz/quizStore.js` | `all`/유형/복습/누적오답 모드만 지원 | 책(`bookId`)·1일치 세트(`setId`) 선택 상태 추가, **미선택 시 `D01 → D02` 순차 풀이** 및 다음 세트 이어하기, v3 저장 키 적용 |
| `src/quiz/lifetime.js` | 문항별 횟수만 저장, 삭제 API 없음 | `yunha_english_quiz_wrong_notes_v2` 스키마 도입: 풀이 맥락(`chosenText`, `distractorType`, `syntaxCodes`, `elapsedMs` 등) 자동 저장, **사용자 개별/선택 삭제(`dismissNote` / `dismissNotes`)**, 분석 집계 및 JSON 내보내기 API 추가 |
| `src/quiz/quizView.js` | 유형 탭·문제 카드·영구 오답 패널 렌더링 | 책/세트 선택 바, 난이도(`하/중/상`)·구문 코드 배지, **`+10초 연장 (남은 3/3)` 버튼**, 오답 노트 리스트 내 **삭제(개별/선택) UI**, 해설 패널 내 `etymology`·`syntaxNote` 표시 |
| `src/quiz/main.js` | 타이머·채점·이벤트 바인딩 | 책/세트 전환, 순차 이어하기, `+10초` 연장 핸들러, 풀이 소요 시간(`elapsedMs`) 측정 및 오답 삭제 이벤트 연결 |
| `src/quiz/selftest.js` | v1 규칙·영구 오답 테스트 | 난이도 타이머(30/35/40초), `+10초` 세트당 3회 제한·점수 보너스 제외, 1일치 세트 순차/선택 풀이, 오답 자동 저장·사용자 삭제(소프트 삭제) 검증 테스트로 갱신 |
| `quiz.html` / `quiz.css` | 아레나 HUD 및 단일 덱 레이아웃 | 책·세트 선택 바, 난이도/구문 칩, 시간 연장 버튼, 오답 삭제 컨트롤 마크업 및 스타일 추가 |
