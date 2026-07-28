import { readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const mediaDirectory = path.join(process.cwd(), "public", "media", "generated");
const sourceFiles = (await readdir(mediaDirectory)).filter((file) =>
  /\.(png|jpe?g|tiff?)$/i.test(file),
);

if (sourceFiles.length === 0) {
  console.log("No source images found to optimize.");
  process.exit(0);
}

for (const sourceFile of sourceFiles) {
  const inputPath = path.join(mediaDirectory, sourceFile);
  const outputPath = path.join(
    mediaDirectory,
    `${path.basename(sourceFile, path.extname(sourceFile))}.webp`,
  );

  await sharp(inputPath)
    .rotate()
    .resize({
      width: 1800,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84, effort: 6, smartSubsample: true })
    .toFile(outputPath);

  console.log(`${sourceFile} -> ${path.basename(outputPath)}`);
}
