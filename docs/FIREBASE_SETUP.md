# Firebase 연동 설정 가이드 (Google 로그인 + Cloud Firestore)

`noti-board`는 별도 백엔드 서버 없이 **Firebase Authentication (Google 로그인)** 과 **Cloud Firestore**를 사용해 다음 데이터를 클라우드에 저장합니다.

- **공유 보드 (`index.html`)**: `sharedBoards/family` 문서 — 로그인한 모든 Google 계정이 실시간(`onSnapshot`) 공유 열람·편집
- **영어 단어 퀴즈 (`quiz.html`)**: `users/{uid}/apps/quiz_*` — 로그인한 Google 계정별 개인 저장
- **디미고 3D 캠퍼스 (`campus3d.html`)**: `users/{uid}/apps/campus3d` — 로그인한 Google 계정별 개인 저장

---

## 1. Firebase 프로젝트 만들기 (무료 Spark 플랜)

1. [Firebase Console](https://console.firebase.google.com/)에 접속해 **프로젝트 추가**를 클릭합니다.
2. 프로젝트 이름(예: `yunha-noti-board`)을 입력하고 생성합니다. (Google 애널리틱스는 선택 사항)

---

## 2. Google 로그인(Authentication) 활성화 및 도메인 등록

1. 좌측 메뉴 **빌드 > Authentication** → **시작하기**를 클릭합니다.
2. **Sign-in method(로그인 방법)** 탭에서 **Google**을 선택하고 **사용 설정** 스위치를 켠 뒤 프로젝트 지원 이메일을 지정해 **저장**합니다.
3. **Settings(설정) > 승인된 도메인** 탭으로 이동해 아래 도메인들이 모두 등록되어 있는지 확인하고, 없으면 추가합니다.
   - `yunha-noti-board.pages.dev` (운영 배포 도메인)
   - `localhost` (로컬 개발용 — 프로토콜·포트 번호 없이 도메인만 입력)
   - `127.0.0.1` (`node server.js` 기본 로컬 주소용)

---

## 3. Cloud Firestore 데이터베이스 생성

1. 좌측 메뉴 **빌드 > Firestore Database** → **데이터베이스 만들기**를 클릭합니다.
2. 위치는 **`asia-northeast3 (Seoul)`** 를 권장합니다.
3. 보안 규칙 초기 모드는 **프로덕션 모드**로 생성합니다.

---

## 4. Firestore 보안 규칙(`firestore.rules`) 적용

저장소 루트의 [`firestore.rules`](../firestore.rules) 파일 내용을 적용합니다.

### 방법 A. Firebase Console에서 바로 붙여넣기 (가장 간단)
1. **Firestore Database > 규칙(Rules)** 탭으로 이동합니다.
2. [`firestore.rules`](../firestore.rules) 전체 내용을 복사해 붙여넣고 **게시(Publish)** 를 클릭합니다.

### 방법 B. Firebase CLI로 배포
```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add   # 방금 만든 프로젝트 선택
npx -y firebase-tools@latest deploy --only firestore:rules
```

---

## 5. 웹 앱 설정값(`FIREBASE_CONFIG`) 연결

1. Firebase Console 좌측 상단 **프로젝트 개요 옆 톱니바퀴 > 프로젝트 설정**으로 이동합니다.
2. 아래쪽 **내 앱**에서 **웹(`</>`)** 아이콘을 클릭해 웹 앱을 등록합니다. (Firebase Hosting 체크박스는 비워 두어도 됩니다.)
3. 화면에 표시된 `firebaseConfig` 값을 [`src/firebase/config.js`](../src/firebase/config.js)의 `FIREBASE_CONFIG`에 붙여넣습니다.

```js
export const FIREBASE_CONFIG = {
  apiKey: 'AIza...',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project',
  storageBucket: 'your-project.firebasestorage.app',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef...',
};
```

> **참고**: Firebase 웹 `apiKey`와 `firebaseConfig`는 브라우저 클라이언트가 Firebase에 연결할 때 사용하는 공개 식별자이며, 실제 데이터 접근 제어는 `firestore.rules`와 Google Auth 승인된 도메인이 담당합니다.

---

## 6. 기존 Google Sheets 보드 데이터 가져오기 (선택)

- `sharedBoards/family` 문서가 비어 있는 최초 로그인 시, 기존 `syncUrl`(Google Sheets Apps Script)에서 데이터를 자동으로 1회 불러와 Firestore에 저장합니다.
- 수동으로 다시 가져오려면 로그인 후 보드 우측 상단 **설정(⚙) > 기존 Sheets에서 데이터 가져오기** 버튼을 누르면 됩니다.
