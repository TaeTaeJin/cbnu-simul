// 화면 위에 잠깐 얹는 효과. 장면이 바뀌어도 남도록 DOM에 그리고, 입력은 받지 않는다(D97).
import { effectsOn } from './effects';
import { WIDTH } from './scale';

function spawn(left: number, top: number, width: number, height: number, style: Partial<CSSStyleDeclaration>, frames: Keyframe[], ms: number): void {
  const dot = document.createElement('div');
  Object.assign(dot.style, {
    position: 'fixed', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
    pointerEvents: 'none', zIndex: '10', boxSizing: 'border-box',
  }, style);
  // 전체 화면에서는 그 요소 안에 있어야 보인다
  (document.fullscreenElement ?? document.body).append(dot);
  dot.animate(frames, { duration: ms, easing: 'ease-out' }).onfinish = () => dot.remove();
}

/** 누른 자리에서 작은 조각이 흩어진다. */
export function spark(x: number, y: number): void {
  if (!effectsOn()) return;
  ['#ffd94f', '#fff0f2', '#f29db0', '#ffd94f', '#fff0f2', '#f29db0'].forEach((color, i) => {
    const angle = (i / 6) * Math.PI * 2 + 0.4;
    spawn(x - 3, y - 3, 6, 6, { background: color }, [
      { transform: 'translate(0, 0)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * 28}px, ${Math.sin(angle) * 28}px)`, opacity: 0 },
    ], 380);
  });
}

/** 버튼이 눌린 테두리. 좌표는 게임 화면(640×360) 기준이다. */
export function pressed(canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number): void {
  if (!effectsOn()) return;
  const r = canvas.getBoundingClientRect();
  const k = r.width / WIDTH;
  spawn(r.left + x * k, r.top + y * k, w * k, h * k, { border: `${Math.max(2, 2 * k)}px solid #ffd94f`, background: 'rgba(255, 217, 79, .35)' }, [
    { transform: 'scale(1)', opacity: 1 },
    { transform: 'scale(.92)', opacity: 0 },
  ], 220);
}
