#! /usr/bin/env bun
import Bun from "bun";
import fs from "fs";
import { resolve } from "path";
import { parseArgs, styleText } from "util";
import { version } from "./package.json";
import {
  color,
  debounce,
  killProcess,
  noop,
  resetScreen,
  timeout,
  waitForInput,
} from "./utils.js";


/** @typedef {{ wd: string, pattern: string, command: string, timeout: string }} Args */
const args = await (async () => {
  const help_text =
    //
    `Usage:
  fwatch <pattern> --wd <working dir> -c "<command>"
  fwatch *.js -c "echo FILE CHANGED: $FWATCH_CHANGES"

  v${version}
`;

  try {
    const help = parseArgs({
      args: Bun.argv,
      options: {
        help: {
          type: "boolean",
          short: "h",
        },
      },
      strict: false,
      allowPositionals: true,
    }).values.help;

    if (help) {
      console.log(help_text);
      process.exit(0);
    }

    const wd = parseArgs({
      args: Bun.argv,
      options: { wd: { type: "string", default: process.cwd() } },
      strict: false,
      allowPositionals: true,
    }).values.wd;

    const fwatch_file = resolve(wd, ".fwatch");

    const default_command = await Bun.file(fwatch_file).text().catch(noop);

    /** @type {{ values: Args, positionals: string[] }} */
    const { values: args, positionals: pattern } = parseArgs({
      args: Bun.argv.slice(2),
      options: {
        wd: {
          type: "string",
          default: process.cwd(),
        },
        timeout: {
          type: "string",
          short: "t",
          default: "200",
        },
        command: {
          type: "string",
          short: "c",
          default: default_command,
        },
      },
      strict: true,
      allowPositionals: true,
    });

    if (!args.command) throw new Error("--command, -c option required");

    await Bun.write(fwatch_file, args.command).catch(noop);

    args.pattern = pattern[0] || "*";
    if (args.pattern.startsWith("./")) args.pattern = args.pattern.slice(2);

    args.wd = resolve(wd);
    args.timeout = Number(args.timeout);

    // build and enhance command
    args.command_enhanced = [
      "clear;",
      args.command
        .split(/\s*;\s*/g)
        .map((command) => [
          `echo '${color(command)}'`,
          command,
          "if [ $? -ne 0 ]; then exit 0 ; fi ;",
        ]),
      "exit 0;",
    ]
      .flat(2)
      .join("\n");

    return args;
  } catch (error) {
    console.error(error.message);
    console.log(help_text);
    process.exit(0);
  }
})();

const changes = [];
const controller = new AbortController();

process.on("exit", () => {
  controller.abort();
  resetScreen();
});

/** @type {Bun.Subprocess | undefined} */
let cmd_proc;
let killing_proc = false;
const run = debounce(async () => {
  if (cmd_proc) {
    killing_proc = true;
    await killProcess(cmd_proc);
  }
  await timeout(10);
  resetScreen();

  process.env.FWATCH_CHANGES = changes.join(";");
  process.env.FWATCH_WD = args.wd;

  cmd_proc = Bun.spawn(["sh", `-c`, args.command_enhanced], {
    detached: true,
    cwd: args.wd,
    signal: controller.signal,
    stdio: ["inherit", "inherit", "inherit"],
    env: process.env,
    onExit: () => {
      cmd_proc = undefined;
      if (killing_proc) return;
      process.stdout.write(color("Press any key to run\n"));
      process.stdout.write(`${color(args.command)} `);
      process.stdin.setRawMode(true).once("data", waitForInput);
    },
  });
  killing_proc = false;
  changes.splice(0, changes.length);
}, args.timeout);

await run();
const glob = new Bun.Glob(args.pattern);
fs.watch(
  args.wd,
  { recursive: true, signal: controller.signal },
  (_, filename) => {
    if (glob.match(filename || "")) {
      run();
    }
  }
);

// ctrl+c handler
(function ctrlCHandler() {
  let last_ctrl_c = 0;
  process.stdin.setRawMode(true);
  process.stdin.on("data", async (data) => {
    if (data.toString() === "\u0003") {
      if (!cmd_proc) {
        process.exit(0);
      } else if (Date.now() - last_ctrl_c < 300) {
        await killProcess(cmd_proc);
      }
      last_ctrl_c = Date.now();
    }
  });
})();
