const name = 'stonk';
let count = 1;
count += 1;
console.log(name, count);

const greet = (name) => console.log(`Hello ${name}`);
greet("Pushkar");

const file = {
  name: "form1.json",
  sizeKb: 42
};

console.log(file.name, file.sizeKb);

const sizes = [47, 7, 130];
console.log(sizes.length, sizes[0]);

const big = sizes.filter((e) => e > 40);
const labels = sizes.map((e) => `${e}Kb`);
console.log(big, labels);

try {
  JSON.parse("{ this is not json}");
  console.log("parse success");
} catch(err) {
  console.error("caught: ", err.message);
}

console.log("still running");
