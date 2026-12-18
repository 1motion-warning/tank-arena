export const STEP = 1 / 60;

/** 固定步长主循环：逻辑与帧率解耦，可测试 */
export function startLoop(
  update: (dt: number) => void,
  draw: () => void,
  maxSteps = 5,
): void {
  let acc = 0;
  let last = performance.now();
  const frame = (now: number): void => {
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;
    let n = 0;
    while (acc >= STEP && n++ < maxSteps) { update(STEP); acc -= STEP; }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
