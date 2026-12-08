/**
 * 全局单例秒级时钟。
 * 页面内多个倒计时共用一个 setInterval，避免每个实例各起一个定时器带来的开销，
 * 同时统一跟随页面可见性：页面隐藏时暂停，可见时立即校准并继续。
 */
const subscribers = new Set();
let timer = null;
let now = Date.now();

function tick() {
  now = Date.now();
  subscribers.forEach(fn => {
    try { fn(now); } catch (e) { /* 单个订阅者异常不影响其它倒计时 */ }
  });
}

function start() {
  if (timer || typeof window === 'undefined') return;
  timer = setInterval(tick, 1000);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else if (subscribers.size) {
      tick();
      start();
    }
  });
}

/** 订阅秒级时钟，返回取消订阅函数 */
export function subscribeClock(fn) {
  subscribers.add(fn);
  start();
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size) stop();
  };
}

export function currentTime() {
  return now;
}
