/** 전체 화면을 켜고 끈다. 지원하지 않거나 막히면 아무 일도 하지 않는다. */
export function toggleFullscreen(): void {
  const change = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
  change?.catch(() => {});
}
