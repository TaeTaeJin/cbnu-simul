// 사람처럼 화면을 보고 눌러 보는 도구(페르소나 플레이 피드백). 사용법은 docs/06-testing.md
//   node tests/e2e/persona.mjs serve            서버를 켠다(한 번만)
//   node tests/e2e/persona.mjs <이름> 1 Enter    키를 차례로 누르고 화면을 찍는다
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { findBrowser, serve } from './browser.mjs';
import { CACHE } from './policy.mjs';

const PORT = 8799;
const [who, ...commands] = process.argv.slice(2);

/** 브라우저 안에서 실행: 화면에 보이는 글. 그림만으로 읽기 어려울 때 참고한다. */
function texts() {
  return window.__g.scene.getScenes(true).flatMap((s) => s.children.list)
    .filter((c) => c.type === 'Text' && c.visible && c.alpha > 0.1 && c.text.trim()).map((c) => c.text.replace(/\n/g, ' / '))
    .filter((t, i, all) => !/^[^|]{1,9}[+-]\d+$/.test(t) || !all.some((o, k) => k !== i && o.length > t.length && o.includes(t))); // 버튼 위에 덧그린 색 글자는 뺀다
}
const inDodge = () => window.__g.scene.getScenes(true)[0]?.sys.settings.data.state?.battle?.step === 'dodge';

async function run(player, name, list) {
  const { page } = player;
  const shots = [];
  const shoot = async () => {
    const path = resolve(CACHE, 'persona', `${name}-${String(++player.shot).padStart(3, '0')}.png`);
    await page.screenshot({ path });
    shots.push(path);
  };
  for (const c of list) {
    const [verb, value] = c.split('=');
    if (verb === 'click') { // click=320,180 (게임 화면 640×360 기준)
      const [x, y] = value.split(',').map(Number);
      await page.waitForTimeout(320);
      await page.mouse.click(x * 2, y * 2);
    } else if (verb === 'hover') {
      const [x, y] = value.split(',').map(Number);
      await page.mouse.move(x * 2, y * 2);
    } else if (verb === 'skill') { // skill=2,4 앞으로 회피 결과(피격, 조각). skill=real이면 실제 탄막
      player.skill = value === 'real' ? null : value.split(',').map(Number);
      await page.evaluate((k) => (k ? window.__g.registry.set('dodgeResult', { hits: k[0], shards: k[1] }) : window.__g.registry.remove('dodgeResult')), player.skill);
    } else if (verb === 'shot') await shoot();
    else if (verb === 'wait') await page.waitForTimeout(Math.min(5000, Number(value)));
    else if (verb === 'reload') {
      await page.reload();
      await page.waitForFunction(() => window.__g?.scene.getScenes(true).length);
      if (player.skill) await page.evaluate((k) => window.__g.registry.set('dodgeResult', { hits: k[0], shards: k[1] }), player.skill);
    } else if (verb === 'load') { // load=절대경로: 저장 글이 든 파일로 이어서 한다
      const cookies = { cbnu_save: readFileSync(value, 'utf8').trim(), cbnu_tutorial: '1', cbnu_battle_guide: '1' };
      await page.context().addCookies(Object.entries(cookies).map(([name, text]) => ({ name, value: text, url: page.url() })));
      await page.reload();
      await page.waitForFunction(() => window.__g?.scene.getScenes(true).length);
      if (player.skill) await page.evaluate((k) => window.__g.registry.set('dodgeResult', { hits: k[0], shards: k[1] }), player.skill);
    } else await page.keyboard.press(verb);
    await page.waitForTimeout(450);
    // 실제 탄막: 방향키를 번갈아 누르며 끝까지 가고, 도중 화면을 찍는다
    if (!player.skill && await page.evaluate(inDodge)) {
      const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
      for (let i = 0; i < 40 && await page.evaluate(inDodge); i++) {
        await page.keyboard.down(keys[i % 4]);
        await page.waitForTimeout(300);
        if (i % 7 === 4) await shoot();
        await page.keyboard.up(keys[i % 4]);
      }
      await page.waitForTimeout(400);
    }
  }
  await shoot();
  return { shots, texts: await page.evaluate(texts), errors: player.errors.splice(0) };
}

if (who === 'serve') {
  mkdirSync(resolve(CACHE, 'persona'), { recursive: true });
  const site = await serve();
  const browser = await chromium.launch({ executablePath: findBrowser() });
  const players = new Map();
  createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const { name, list } = JSON.parse(body);
      if (!/^[a-z0-9]+$/.test(name)) throw new Error('이름은 영문 소문자와 숫자만');
      if (!players.has(name)) {
        const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
        const player = { page, shot: 0, skill: [2, 4], errors: [] };
        page.on('pageerror', (e) => player.errors.push(e.message));
        await page.goto(site.url);
        await page.waitForFunction(() => window.__g?.scene.getScenes(true).length);
        await page.evaluate(() => window.__g.registry.set('dodgeResult', { hits: 2, shards: 4 }));
        players.set(name, player);
      }
      res.end(JSON.stringify(await run(players.get(name), name, list)));
    } catch (e) {
      res.end(JSON.stringify({ failed: e.message }));
    }
  }).listen(PORT, '127.0.0.1', () => console.log('준비됨'));
} else if (who) {
  const res = await fetch(`http://127.0.0.1:${PORT}`, { method: 'POST', body: JSON.stringify({ name: who, list: commands }) });
  const { shots, texts: seen, errors, failed } = await res.json();
  if (failed) throw new Error(failed);
  console.log(`화면: ${shots.join('\n      ')}\n글: ${seen.join(' | ')}${errors.length ? `\n오류: ${errors.join(' | ')}` : ''}`);
}
