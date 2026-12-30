const fs = require("node:fs");
fs.cpSync("public", "dist", { recursive: true });
fs.cpSync("image", "dist/image", { recursive: true });
for (const file of ["index.html", "recipes.html"])
  fs.copyFileSync(file, "dist/" + file);
fs.copyFileSync("node_modules/lucide/dist/umd/lucide.min.js", "dist/icons.js");
for (const [font, weight] of [
  ["dm-sans", 400],
  ["dm-sans", 600],
  ["fraunces", 600],
])
  fs.copyFileSync(
    `node_modules/@fontsource/${font}/files/${font}-latin-${weight}-normal.woff2`,
    `dist/${font}${weight}.woff2`,
  );
