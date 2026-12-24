/**
 * 强制横屏：先尝试系统的 Screen Orientation 锁定（Android Chrome + 全屏时可用），
 * 失败也无所谓——CSS 层会把整个画面转 90°，效果一样是横屏。
 */
type OrientableScreen = Screen & {
  orientation?: ScreenOrientation & { lock?: (o: string) => Promise<void> };
};

export function lockLandscape(): void {
  if (typeof window === 'undefined') return;
  try {
    const so = (window.screen as OrientableScreen).orientation;
    void so?.lock?.('landscape').catch(() => {});
  } catch {
    // 浏览器不支持或被权限策略拒绝时忽略
  }
}

export function unlockOrientation(): void {
  if (typeof window === 'undefined') return;
  try {
    (window.screen as OrientableScreen).orientation?.unlock?.();
  } catch {
    // 忽略
  }
}
