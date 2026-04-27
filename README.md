# baby-tip

매일 아기의 개월 수에 맞는 육아 꿀팁을 생성하고 텔레그램으로 발송하는 자동화 도구입니다.

- 새벽 4시: Claude Code CLI로 최신 소아과 지침 기반 꿀팁 생성
- 아침 9시: 텔레그램 봇으로 발송

생성되는 꿀팁은 매일 3가지 항목을 포함합니다:
- 🍚 오늘의 유아식 메뉴 추천
- 🎲 오늘의 놀이 · 자극 꿀팁
- 📚 오늘의 교육 꿀팁

각 항목에는 AAP·WHO·대한소아과학회 등 공신력 있는 출처가 함께 표시됩니다.

---

## 사전 준비

- [Claude Code CLI](https://claude.ai/code) 설치 및 로그인 완료
- 텔레그램 봇 토큰 및 Chat ID

---

## 설치

```bash
git clone https://github.com/YOUR_USERNAME/baby-tip.git
cd baby-tip
cp .env.example .env
```

`.env` 파일을 열어 아래 항목을 채워주세요:

```
BABY_NAME=홍길동
BABY_BIRTH_DATE=2025-01-27        # YYYY-MM-DD 형식
TELEGRAM_BOT_TOKEN=123456789:AAF-...
TELEGRAM_CHAT_ID=123456789
```

### 텔레그램 봇 만들기

1. 텔레그램에서 `@BotFather` 검색 → `/newbot` 으로 봇 생성
2. 발급받은 Bot Token을 `TELEGRAM_BOT_TOKEN`에 입력
3. 생성한 봇에게 아무 메시지나 보낸 뒤, 아래 URL로 Chat ID 확인:
   ```
   https://api.telegram.org/bot<TOKEN>/getUpdates
   ```
   응답의 `"chat":{"id": ...}` 값을 `TELEGRAM_CHAT_ID`에 입력

---

## 실행

```bash
# 꿀팁 생성 (data/tip-YYYY-MM-DD.json 에 저장)
node src/generate.js

# 텔레그램 발송
node src/send.js
```

---

## cron 자동화

```bash
bash setup-cron.sh
```

아래 두 cron 항목이 등록됩니다:

| 시각 | 동작 |
|------|------|
| 매일 새벽 4시 | 꿀팁 생성 |
| 매일 아침 9시 | 텔레그램 발송 |

로그는 `data/generate.log`, `data/send.log` 에 기록됩니다.

등록 확인:
```bash
crontab -l | grep baby-tip
```

---

## 파일 구조

```
baby-tip/
├── src/
│   ├── generate.js   # 꿀팁 생성 (claude -p + WebSearch)
│   └── send.js       # 텔레그램 발송
├── data/             # 생성된 꿀팁 JSON (gitignore)
├── .env.example      # 환경변수 템플릿
├── setup-cron.sh     # cron 등록 스크립트
└── package.json
```

---

## 동작 원리

`generate.js`는 `claude -p --allowedTools WebSearch` 를 호출해 Claude Code CLI가 웹 검색으로 최신 소아과 지침을 직접 찾아보고 꿀팁을 작성하게 합니다. Anthropic API 키가 별도로 필요하지 않으며, 로컬에 설치된 Claude Code CLI의 인증을 그대로 사용합니다.
