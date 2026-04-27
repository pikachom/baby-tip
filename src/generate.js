#!/usr/bin/env node

'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CLAUDE_BIN = process.env.CLAUDE_BIN || 'claude';

function getAgeInMonths() {
  const birthDate = new Date(process.env.BABY_BIRTH_DATE);
  if (isNaN(birthDate)) throw new Error('BABY_BIRTH_DATE is missing or invalid in .env (expected: YYYY-MM-DD)');
  const now = new Date();
  let months = (now.getFullYear() - birthDate.getFullYear()) * 12
    + (now.getMonth() - birthDate.getMonth());
  if (now.getDate() < birthDate.getDate()) months -= 1;
  return Math.max(0, months);
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function main() {
  const ageMonths = getAgeInMonths();
  const today = getTodayKey();
  const dataDir = path.join(__dirname, '..', 'data');
  const tipFile = path.join(dataDir, `tip-${today}.json`);

  if (fs.existsSync(tipFile)) {
    console.log(`[generate] Already generated for ${today}, skipping.`);
    return;
  }

  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const babyName = process.env.BABY_NAME || '아기';

  const prompt = `당신은 소아과 전문 육아 컨설턴트입니다.

생후 ${ageMonths}개월 아기를 위한 오늘의 육아 꿀팁을 아래 3가지 항목으로 작성해주세요.

--- 작성 지침 ---
1. 웹 검색으로 2025년 이후 최신 소아과 지침(AAP·WHO·대한소아과학회·KCDC 등) 또는 공신력 있는 유아 발달 연구/서적을 반드시 확인하고 참고하세요.
2. 생후 ${ageMonths}개월 발달 단계에 정확히 맞는 내용만 작성하세요.
3. 각 항목마다 근거 출처(기관명·지침명·연구명 등)를 한 줄로 명시하세요.
4. 부모가 오늘 바로 실천할 수 있는 구체적 행동 지침을 포함하세요.
5. 이모지와 줄바꿈을 활용해 읽기 편하고 친근하게 작성하세요.
6. 내용을 왜곡하거나 과장하지 마세요.
7. **bold**, ##heading 같은 마크다운 문법은 절대 사용하지 마세요. 강조는 이모지로만 표현하세요.

--- 출력 형식 (이 형식을 정확히 따르세요) ---

🍚 ${babyName}를 위한 오늘의 메뉴 추천

(생후 ${ageMonths}개월에 적합한 식재료·조리법·주의사항 포함. 구체적인 메뉴 1가지 제안.)

📎 근거: (출처 기관/지침명)

---

🎲 ${babyName}를 위한 오늘의 놀이 · 자극 꿀팁

(구체적인 놀이 방법, 준비물, 진행 순서 포함.)

📎 근거: (출처 기관/연구명)

---

📚 ${babyName}를 위한 오늘의 교육 꿀팁

(언어·인지·사회정서·운동 발달 중 하나. 오늘 바로 실천할 수 있는 방법 포함.)

📎 근거: (출처 기관/지침명)

--- 주의 ---
위 형식 그대로 출력하세요. 앞뒤에 인사말이나 부가 설명을 붙이지 마세요.`;

  console.log(`[generate] Calling claude -p for ${ageMonths}-month-old baby (${today})...`);

  const result = spawnSync(
    CLAUDE_BIN,
    ['-p', '--allowedTools', 'WebSearch'],
    { input: prompt, encoding: 'utf8', timeout: 120_000, maxBuffer: 10 * 1024 * 1024 }
  );

  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || 'claude exited with non-zero status');

  const tip = result.stdout.trim();
  if (!tip) throw new Error('claude returned empty output');

  const tipRecord = { date: today, ageMonths, tip, generatedAt: new Date().toISOString() };
  fs.writeFileSync(tipFile, JSON.stringify(tipRecord, null, 2), 'utf8');

  console.log(`[generate] Saved: ${tipFile}`);
  console.log(`[generate] Tip:\n${tip}`);
}

try {
  main();
} catch (err) {
  console.error('[generate] ERROR:', err.message);
  process.exit(1);
}
