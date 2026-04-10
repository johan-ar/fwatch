let r = 3;
let i = 0;
setInterval(() => {
  process.stdout.cursorTo(1, r);
  process.stdout.clearLine(0);
  process.stdout.write(`${i++}`);
}, 500);

process.on("SIGINT", () => {
  console.log("exiting");
});
