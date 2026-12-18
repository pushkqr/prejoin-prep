import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";

async function readFiles(path) {
  try {
    const entries = await readdir(path, { withFileTypes: true });
    const files = entries.filter((e) => e.isFile() && extname(e.name).toLowerCase() == ".json");

    const settled = await Promise.allSettled(
      files.map(async (e) => {
        const content = await readFile(join(path, e.name), "utf-8");
        return JSON.parse(content);
      })
    );

    const out = [];
    let success = 0;

    for (let i = 0; i < settled.length; i++) {
      if (settled[i].status === 'fulfilled') {
        success++;
        out.push(`Name: ${files[i].name} Content: ${JSON.stringify(settled[i].value)}`);
      }
      else {
        out.push(`Name: ${files[i].name} Failed: ${settled[i].reason.message}`)
      }
    }

    if (success < settled.length) {
      process.exitCode = 1;
    }

    return {out, success, failed: settled.length - success};

  } catch (err) {
    console.error(`Directory error: ${err.message}`);
    process.exitCode = 1;
    return {null, success: 0, failed: 0};
  }
}

const path = process.env.INBOX_DIR ?? "./inbox";
const {out, success, failed} = await readFiles(path);

console.log(`${success} ok, ${failed} bad`);
console.log(out);
