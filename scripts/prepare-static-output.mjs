import { cp, rm } from "node:fs/promises";
import path from "node:path";

const exportDirectory = path.join(process.cwd(), "out");
const publishDirectory = path.join(process.cwd(), "dist");

await rm(publishDirectory, { recursive: true, force: true });
await cp(exportDirectory, publishDirectory, { recursive: true });

console.log("Prepared static deployment output in dist/.");
