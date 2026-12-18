console.log("1: start");

setTimeout(() => console.log("2: timeout"), 0);

Promise.resolve().then(() => console.log("3: promise"));

(async () => {
  console.log("4: inside async fn");
  await null;
  console.log("5: after await");
})();

console.log("6: end");
