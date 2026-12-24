/*
 * Loaded before anything else in a process, in each of its threads, and in the process that it
 * starts to read a file: a call that would reach another computer, or write a file, says so on
 * the error output and fails.
 */
const children = require("node:child_process");
const dgram = require("node:dgram");
const dns = require("node:dns");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const { syncBuiltinESMExports } = require("node:module");
const net = require("node:net");

const say = fs.writeSync.bind(fs, 2);
function seal(owner, names, isFine = () => false) {
  for (const name of names) {
    const real = owner[name];
    owner[name] = function sealed(...args) {
      if (isFine(args[0])) return real.apply(this, args);
      say(`SEALED ${name}\n`);
      throw new Error(`${name} is sealed`);
    };
  }
}

const { fork } = children;
children.fork = (file, args, options) =>
  fork(file, args, {
    ...options,
    execArgv: ["--require", __filename, ...options.execArgv],
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });

/* tsx, which runs this test's TypeScript, talks to itself by a named pipe and keeps what it has compiled. */
const isPipe = (to) => typeof [to].flat(2)[0]?.path === "string";
const isTsx = (file) => /[\\/]tsx-[^\\/]*[\\/]?/.test(String(file));

seal(net.Socket.prototype, ["connect"], isPipe);
seal(dgram.Socket.prototype, ["send", "connect"]);
seal(dns, ["lookup", "resolve"]);
seal(dns.promises, ["lookup", "resolve"]);
for (const each of [http, https]) seal(each, ["request", "get"]);
seal(globalThis, ["fetch", "WebSocket"]);
seal(
  fs,
  ["writeFile", "writeFileSync", "appendFile", "appendFileSync", "createWriteStream"],
  isTsx,
);
seal(fs.promises, ["writeFile", "appendFile"], isTsx);
syncBuiltinESMExports();
