import Bun from "bun";
import { styleText } from "util";

export function noop() {}

export function waitForInput(data) {
  if (/[\w\s]/gi.test(data.toString())) {
    run();
  } else {
    process.exit(0);
  }
}

let color_i = 0;
/**
 * @param {string} text
 * @returns {string}
 */
export function color(text) {
  const COLORS = [
    "yellowBright",
    "blueBright",
    "magentaBright",
    "cyanBright",
    "greenBright",
  ];
  return styleText(
    "bold",
    styleText(COLORS[(color_i = (color_i + 1) % COLORS.length)], text)
  );
}

/**
 * @template Fn
 * @param {Fn} fn
 * @returns {Fn}
 */
export function debounce(fn, wait = 0) {
  let timer = 0;
  let pending = Promise.resolve();
  return async (...args) => {
    await pending;
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        pending = fn();
      },
      wait,
      ...args
    );
  };
}

/**
 * @template T
 * @param {number} ms
 * @param {T} result
 * @returns {Promise<T>}
 */
export function timeout(ms = 0, result) {
  return new Promise((r) => setTimeout(r, ms, result));
}

export function resetScreen() {
  process.stdout.write("\x1b[2J\x1b[H");
  process.stdout.cursorTo(0, 0);
}

/**
 * Asynchronously attempts to terminate a process by sending termination signals.
 *
 * Tries to kill the process identified by `proc.pid` using the "SIGTERM" and
 * "SIGKILL" signals. Continues until the process exits or the timeout expires.
 *
 * @param {Bun.Subprocess} proc - The process object containing a `pid` and an `exited` promise.
 */
export async function killProcess(proc) {
  for (let signal of ["SIGTERM", "SIGKILL"]) {
    await killProcessGroup(proc.pid, signal);
    if ((await Promise.race([proc.exited, timeout(10, false)])) !== false) {
      break;
    }
  }
}

/**
 * @param {number} pid
 * @param {NodeJS.Signals} signal
 */
export async function killProcessGroup(pid, signal) {
  try {
    await Bun.spawn([
      "sh",
      "-c",
      `kill -${signal.slice(3)} -$(ps -o pgid= ${pid} | grep -o '[0-9]*')`,
    ]).exited;
  } catch (error) {
    console.error(error);
  }
}
