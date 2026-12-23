// 실제 브라우저에서 루트를 플레이하며 행동마다 화면의 상태를 규칙 엔진과 대조한다.
import { existsSync, readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { CACHE, ROOT, decide, dodgeResult, finished } from './policy.mjs';
import { SEED } from './routes.mjs';
import { BATTLE_SUBMENUS, BROWSE, BROWSE_NEXT, NOT_ACTIONS, QUICK, SUBMENUS, actionKey, buttonPath, matches } from './ui.mjs';

const SAVE = 'cbnu_save';
/** 키 순서와 상관없이 비교할 수 있는 글. 저장을 되살리면 키 순서가 바뀔 수 있다. */
const text = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const newest = (dir, pick) => (existsSync(dir) ? readdirSync(dir).filter((n) => pick.test(n)).sort().reverse().map((n) => join(dir, n)) : []);

/** CHROME_PATH, 이미 받아 둔 크로미움 순서. 없으면 playwright-core의 기본 위치를 쓴다. */
export function findBrowser() {
  const cached = newest(join(homedir(), '.cache/ms-playwright'), /^chromium_headless_shell/)
    .map((dir) => join(dir, 'chrome-headless-shell-linux64/chrome-headless-shell'));
  return [process.env.CHROME_PATH, ...cached].find((path) => path && existsSync(path));
}

/** 점검용으로 빌드해 정적 서버로 띄운다. */
export async function serve() {
  const dir = resolve(CACHE, 'app');
  await build({ root: ROOT, mode: 'e2e', logLevel: 'error', build: { outDir: dir, emptyOutDir: true } });
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/^\/cbnu-simul\//, '/');
    const file = join(dir, path === '/' ? 'index.html' : path);
    if (!file.startsWith(dir) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { url: `http://127.0.0.1:${server.address().port}/cbnu-simul/`, close: () => server.close() };
}

/** 브라우저 안에서 실행: 새로 그려진 장면의 버튼과 상태를 읽는다. */
function readScene() {
  const scene = window.__g?.scene.getScenes(true)[0];
  const list = scene?.children.list;
  if (!list || list.length < 3 || list[0].e2eSeen) return null;
  if (scene.sys.settings.data.state?.battle?.step === 'dodge') return null; // 회피가 끝나면 읽는다
  const buttons = [];
  const clipped = [];
  const quick = {}; // 상점·가방·도움말 단추의 자리
  list.forEach((c, i) => {
    if (c.type === 'Rectangle' && c.input) {
      const text = list[i + 1];
      buttons.push({ text: text.text.replace(/^\d\. /, '').replace(/^(✓ |★)/, ''), x: c.x + c.width / 2, y: c.y + c.height / 2, on: c.alpha > 0.5 });
      // 글자 상자에는 위아래 여백이 있어 조금 넘는 것은 허용한다
      if (text.height > c.height + 4 || text.width > c.width) clipped.push(`버튼 넘침: ${text.text}`);
    } else if (c.type === 'Text') {
      const left = c.x - c.displayOriginX;
      const top = c.y - c.displayOriginY;
      if (c.input && /^\S+ [SBH]$/.test(c.text)) quick[c.text.split(' ')[0]] = { x: left + c.width / 2, y: top + c.height / 2 };
      if (left < -1 || left + c.width > 641 || top < -1 || top + c.height > 362) clipped.push(`화면 밖: ${c.text}`);
    }
  });
  const data = scene.sys.settings.data;
  return { scene: scene.scene.key, sub: data.sub ?? '', state: data.state, buttons, quick, clipped: clipped.map((t) => t.replace(/\n/g, ' / ')) };
}

class Player {
  constructor(page, core, mouse, onView) {
    Object.assign(this, { page, core, mouse, onView, clicks: 0, tutorials: 0, bossGuides: 0, guide: false, real: false });
  }
  async read() {
    const handle = await this.page.waitForFunction(readScene, undefined, { timeout: this.real ? 60000 : 10000 });
    this.view = await handle.jsonValue();
    this.onView(this.view);
    return this.view;
  }
  async press(label) {
    const { buttons, scene, sub } = this.view;
    const i = buttons.findIndex((b) => matches(b.text, label));
    const spot = scene === 'campus' && QUICK[label] ? this.view.quick[label] : undefined;
    if (!spot && !buttons[i]?.on) throw new Error(`버튼 ${i < 0 ? '없음' : '꺼짐'}: ${label} (${scene}/${sub})`);
    await this.page.evaluate(() => { window.__g.scene.getScenes(true)[0].children.list[0].e2eSeen = true; });
    if (this.mouse) {
      await this.page.waitForTimeout(320); // 장면 시작 직후의 클릭은 게임이 무시한다
      const box = await this.page.locator('canvas').first().boundingBox();
      const { x, y } = spot ?? buttons[i];
      await this.page.mouse.click(box.x + (x * box.width) / 640, box.y + (y * box.height) / 360);
    } else if (spot) {
      await this.page.keyboard.press(QUICK[label]);
    } else if (i < 9) {
      await this.page.keyboard.press(String(i + 1));
    } else {
      for (let k = 0; k < buttons.length; k++) await this.page.keyboard.press('ArrowRight');
      for (let k = buttons.length - 1; k > i; k--) await this.page.keyboard.press('ArrowLeft'); // 끝에서 되돌아온다
      await this.page.keyboard.press('Enter');
    }
    this.clicks += 1;
    await this.read();
    // 튜토리얼(D71)은 첫 행동 턴에 저절로 뜬다. guide면 끝까지 넘기고 아니면 건너뛴다
    if (this.view.scene === 'tutorial') {
      const last = this.view.buttons.some((b) => matches(b.text, '시작하기'));
      this.tutorials += last || !this.guide ? 1 : 0;
      return this.press(!this.guide ? '건너뛰기' : last ? '시작하기' : '다음');
    }
    if (this.view.scene === 'turnEnd') { // 시험 직전의 턴 정리(D148)
      this.turnEnds = (this.turnEnds ?? 0) + 1;
      return this.press(this.view.buttons[0].text.split('\n')[0]);
    }
    if (this.view.scene === 'battle' && this.view.buttons.some((b) => matches(b.text, '알겠어요'))) {
      this.bossGuides += 1;
      return this.press('알겠어요');
    }
    return this.view;
  }
  async toRoot() {
    while (this.view.scene === 'campus' && this.view.sub) await this.press('돌아가기');
  }
  async perform(action, state) {
    const isOffer = action.type === 'acceptOffer' || action.type === 'declineOffer';
    const path = buttonPath(this.core, action, state);
    if (isOffer && this.view.sub === 'offer') path.shift();
    else if (this.view.scene === 'create' && this.view.sub === 'trait') path.shift();
    else if (this.view.sub === 'browse' && state.phase === 'semesterStart') path.splice(0, 1, ...(action.type === 'next' ? [BROWSE_NEXT] : []));
    else await this.toRoot();
    if (this.view.scene === 'battle' && this.view.sub === 'result') await this.press('계속');
    for (const label of path) await this.press(label);
  }
  /** 모든 메뉴를 열어 켜진 버튼을 모은다. 끝나면 첫 메뉴로 돌아온다. */
  async enabledPaths(trail = []) {
    const found = [];
    const { scene, buttons } = this.view;
    const quick = scene === 'campus' && !trail.length ? ['상점', '도움말'].filter((label) => this.view.quick[label]) : [];
    for (const label of [...buttons.filter((b) => b.on).map((b) => b.text.split('\n')[0]), ...quick]) {
      // 4-2 첫 턴에는 도움말 안에 진로 변경이 있다(M4-5)
      if (scene === 'campus' && !trail.length && matches(label, '도움말') && this.core.availableActions(this.view.state).some((a) => a.type === 'setCareer')) {
        await this.press(label);
        found.push(...(await this.enabledPaths([label])));
        await this.press('돌아가기');
        continue;
      }
      if (NOT_ACTIONS.some((n) => matches(label, n))) continue;
      if (scene === 'create' && !trail.length && matches(label, '입학 특성')) {
        await this.press(label);
        found.push(...(await this.enabledPaths([label])));
        await this.press('돌아가기');
        continue;
      }
      if (scene === 'clubFair' && BROWSE.some((m) => matches(label, m))) {
        await this.press(label);
        found.push(...(await this.enabledPaths([label])).filter((p) => !matches(p[1], BROWSE_NEXT)));
      } else if (scene === 'battle' && !trail.length && BATTLE_SUBMENUS.some((m) => matches(label, m))) {
        await this.press(label);
        found.push(...(await this.enabledPaths([label])));
        await this.press('돌아가기');
      } else if (scene === 'ending' && !trail.length && this.view.state.finalRun?.step === 'apply' && this.view.state.career !== 'grad' && !matches(label, '이번에는 넘기기')) {
        await this.press(label); // 취업은 직군을 고른 뒤 규모를 고른다
        found.push(...(await this.enabledPaths([label])));
        await this.press('돌아가기');
      } else if (matches(label, '턴 마치기') && buttonPath(this.core, { type: 'next' }, this.view.state).length === 1) {
        found.push([...trail, label]); // 과제를 냈으면 확인 없이 바로 넘어간다
      } else if (scene === 'campus' && SUBMENUS.some((m) => matches(label, m)) && trail.length < 2 && !(trail[0] && matches(trail[0], '동아리'))) {
        await this.press(label);
        found.push(...(await this.enabledPaths([...trail, label])));
        await this.press('돌아가기');
      } else found.push([...trail, label]);
    }
    return found;
  }
}

/** 지금 화면에서 할 수 있는 행동. 학기 시작은 공부법, 진로, 나머지를 한 화면씩 차례로 보여 준다(M4-5). */
function onScreen(core, s) {
  const actions = core.availableActions(s);
  const step = s.phase !== 'semesterStart' ? undefined : s.methodCards.length ? 'pickMethod' : s.semester === 6 && s.career === null ? 'setCareer' : undefined;
  return step ? actions.filter((a) => a.type === step) : actions;
}

/** 켜진 버튼과 가능한 행동이 정확히 같은지. 다르면 설명을 돌려준다. */
async function audit(player, core, state) {
  if (player.view.scene === 'battle' && player.view.sub === 'result') await player.press('계속'); // 행동 턴 앞의 해커톤·공모전 결과
  await player.toRoot();
  const shown = await player.enabledPaths();
  const wanted = onScreen(core, state).map((a) => buttonPath(core, a, state));
  const same = (a, b) => a.length === b.length && a.every((label, i) => matches(label, b[i]));
  const missing = wanted.filter((w) => !shown.some((s) => same(s, w)));
  const extra = shown.filter((s) => !wanted.some((w) => same(s, w)));
  if (!missing.length && !extra.length && shown.length === wanted.length) return null;
  return `버튼과 규칙이 다름 (학기 ${state.semester} ${state.phase}) 없는 버튼 ${JSON.stringify(missing)}, 남는 버튼 ${JSON.stringify(extra)}`;
}

/** 회피가 끝난 화면의 상태를 만드는 [피격, 조각]을 찾는다. 규칙 엔진으로 만들 수 없는 상태면 null. */
function matchDodge(core, state, shown) {
  const want = text(shown);
  for (let hits = 0; hits < 27; hits++) {
    for (let shards = 0; shards <= 7; shards++) {
      const next = core.reduce(state, { type: 'dodge', hits, shards }).state;
      if (next !== state && text(next) === want) return { hits, shards, next };
    }
  }
  return null;
}

/** 회피하는 동안 방향키를 번갈아 누른다. */
async function wiggle(page, until) {
  const keys = ['ArrowLeft', 'KeyW', 'ArrowRight', 'KeyS', 'KeyA', 'ArrowDown', 'KeyD', 'ArrowUp'];
  for (let i = 0; !until.done; i++) {
    const key = keys[i % keys.length];
    await page.keyboard.down(key);
    await page.waitForTimeout(350);
    await page.keyboard.up(key);
  }
}

/** 엔딩에서 회고를 끝까지 넘겨 보고, 타이틀로 가는 길의 크레딧을 아무 키로 넘긴다(D163, D164). */
async function finale(player, page) {
  if (player.view.scene === 'battle') await player.press('계속'); // 마지막 전형의 결과 화면
  await player.press('4년의 회고');
  for (let i = 0; i < 2; i++) await player.press('다음');
  // 엔딩 화면은 멈춰 있다 돌아오므로 다시 읽을 수 있게 표시를 지운다
  await page.evaluate(() => { window.__g.scene.getScene('ending').children.list[0].e2eSeen = false; });
  await player.press('닫기');
  await player.press('타이틀로');
  if (player.view.scene !== 'credits') throw new Error(`크레딧이 나오지 않음: ${player.view.scene}`);
  await page.evaluate(() => { window.__g.scene.getScene('credits').children.list[0].e2eSeen = true; });
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await player.read();
  if (player.view.scene !== 'title') throw new Error(`크레딧 뒤에 타이틀이 아님: ${player.view.scene}`);
}

async function playRoute(browser, url, core, id, route, covered) {
  const o = route.browser ?? {};
  const result = { id, name: route.name, actions: 0, clicks: 0, checks: 0, audits: 0, reloads: 0, errors: [], clipped: new Set() };
  const context = await browser.newContext({ viewport: o.mouse ? { width: 1920, height: 1080 } : { width: 640, height: 360 } });
  // 도감에 엔딩이 있어야 입학 특성이 열린다(D161). 따로 정하지 않으면 다 본 것으로 하고, R01은 처음 켠 사람이다
  const seen = o.dex ?? (id === 'R01' ? [] : core.ENDINGS.map((e) => e.id));
  if (seen.length) await context.addCookies([{ name: 'cbnu_dex', value: core.encodeDex({ seen, clears: 1 }), url }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => result.errors.push(`페이지 오류: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && result.errors.push(`콘솔 오류: ${m.text()}`));
  const seed = route.seed ?? SEED;
  await page.addInitScript((value) => {
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      original(array);
      if (array instanceof Uint32Array && array.length === 1) array[0] = value; // 새 게임의 시드
      return array;
    };
  }, seed);
  /** 탄막을 바로 끝낼 결과를 넣는다. 새로고침하면 다시 넣어야 한다. */
  const inject = () => (o.real ? undefined : page.evaluate((value) => window.__g.registry.set('dodgeResult', value), dodgeResult(route)));
  const player = new Player(page, core, o.mouse, (view) => view.clipped.forEach((t) => result.clipped.add(`${view.scene}/${view.sub} ${t}`)));
  player.guide = id === 'R01';
  player.real = Boolean(o.real);
  let state = core.newGame(seed);
  const compare = (where) => {
    result.checks += 1;
    if (text(player.view.state) !== text(state)) throw new Error(`화면과 규칙 엔진의 상태가 다름: ${where}`);
  };
  try {
    await page.goto(url);
    await player.read();
    await inject();
    await player.press('새 게임');
    // 인트로(D70): R01은 끝까지 넘겨 보고 나머지는 건너뛴다
    for (let i = 0; player.view.scene === 'intro' && i < 10; i++) await player.press(id === 'R01' ? '다음' : '건너뛰기');
    compare('새 게임');
    const memo = {};
    let audited = '';
    let entered = null; // 보스전에 들어갈 때의 상태
    let restarted = false;
    while (!finished(state)) {
      const step = `${state.semester}${state.phase}${state.half}${state.battle?.turn ?? ''}`;
      if (o.audit && audited !== step) {
        audited = step;
        const problem = await audit(player, core, state);
        result.audits += 1;
        if (problem) result.errors.push(problem);
      }
      // 지난번처럼(D157): 할 수 있는 턴마다 쓴다. 고르는 규칙은 코어와 같다
      const plan = o.repeat && state.semester >= 1 && !state.thisTurn && !state.offer ? core.repeatPlan(state) : null;
      if (plan) {
        for (const { action } of plan.steps) if (action) state = core.reduce(state, action).state;
        if (!plan.hold) state = core.reduce(state, { type: 'next' }).state;
        await player.toRoot();
        await player.press('지난번처럼 R');
        await player.press(plan.hold ? '행동만 하기' : '이대로 하고');
        result.actions += 1;
        result.repeats = (result.repeats ?? 0) + 1;
        compare('지난번처럼');
        continue;
      }
      const fresh = o.cover ? onScreen(core, state).filter((a) => a.type !== 'next' && !covered.has(actionKey(a))) : [];
      const action = fresh.find((a) => /Offer/.test(a.type)) ?? fresh.find((a) => a.type !== 'assignment') ?? fresh[0] ?? decide(core, state, route, memo);
      covered.add(actionKey(action));
      const before = state;
      state = core.reduce(state, action).state;
      const dodging = state.battle?.step === 'dodge';
      const moving = { done: false };
      const keys = dodging && o.real ? wiggle(page, moving) : null;
      try {
        await player.perform(action, before);
      } finally {
        moving.done = true;
        await keys;
      }
      if (dodging && o.real) {
        const found = matchDodge(core, state, player.view.state);
        if (!found) throw new Error('탄막 결과가 규칙 엔진과 다름');
        (result.dodges ??= []).push(`${found.hits}/${found.shards}`);
        state = found.next;
      } else if (dodging) state = core.reduce(state, { type: 'dodge', ...dodgeResult(route) }).state;
      result.actions += 1;
      compare(JSON.stringify(action));
      if (state.battle && !before.battle) entered = state;
      // 보스전 도중 새로고침하면 같은 보스전이 처음부터(D83)
      if (o.reload && !restarted && state.battle?.turn === 2) {
        restarted = true;
        await page.reload();
        await player.read();
        await inject();
        await player.press('이어하기');
        state = entered;
        result.reloads += 1;
        compare('보스전 도중 이어하기');
      }
      if (state.phase !== before.phase || state.half !== before.half || (before.battle && !state.battle)) {
        const cookies = await context.cookies();
        const part = (name) => cookies.find((c) => c.name === name)?.value ?? '';
        const saved = part(SAVE) && core.decodeSave(part(SAVE) + part(`${SAVE}2`));
        result.checks += 1;
        if (!saved?.ok || text(saved.state) !== text(state)) result.errors.push(`저장이 상태와 다름: ${state.phase}`);
        if (o.reload && result.actions % 3 === 0 && !finished(state)) {
          await page.reload();
          await player.read();
          await inject();
          await player.press('이어하기');
          result.reloads += 1;
          compare('이어하기');
        }
      }
      if (result.actions > 2000) throw new Error('진행이 막힘');
    }
    if (o.repeat && !(result.repeats > 5)) throw new Error(`지난번처럼을 ${result.repeats ?? 0}번밖에 못 씀`);
    if (o.finale) await finale(player, page);
  } catch (e) {
    result.errors.push(e.message.split('\n')[0]);
    mkdirSync(resolve(CACHE, 'shots'), { recursive: true });
    await page.screenshot({ path: resolve(CACHE, 'shots', `${id}.png`) }).catch(() => {});
  }
  if (!result.errors.length && player.tutorials !== 1) result.errors.push(`튜토리얼이 ${player.tutorials}번 나옴(1번이어야 함)`);
  if (!result.errors.length && (player.bossGuides < 2 || player.bossGuides > 3)) result.errors.push(`보스전 안내가 ${player.bossGuides}번 나옴(시험 방식마다 한 번, 최대 3번)`);
  result.clicks = player.clicks;
  result.final = JSON.stringify(state);
  result.clipped = [...result.clipped];
  await context.close();
  return result;
}

/** 브라우저 세 개에 3판씩. 한 브라우저에 더 늘리면 그래픽 처리가 밀려 오히려 느리다. */
export async function playAll(core, routes, onResult, parallel = 3) {
  const site = await serve();
  const browsers = await Promise.all(Array.from({ length: Math.min(3, Math.ceil(Object.keys(routes).length / parallel)) }, () => chromium.launch({ executablePath: findBrowser() })));
  const queue = Object.entries(routes);
  const covered = new Set();
  const results = [];
  try {
    await Promise.all(Array.from({ length: parallel * browsers.length }, async (_, i) => {
      while (queue.length) {
        const [id, route] = queue.shift();
        const result = await playRoute(browsers[i % browsers.length], site.url, core, id, route, covered);
        results.push(result);
        onResult(result);
      }
    }));
  } finally {
    await Promise.all(browsers.map((b) => b.close()));
    site.close();
  }
  return { results, covered };
}
