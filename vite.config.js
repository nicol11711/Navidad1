import { defineConfig } from "vite";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

// El paquete estático conserva las rutas planas de Sites. Solo se actualizan
// los archivos generados, sin tocar la configuración ni el repositorio Git.
function prepareSite() {
  const html = readFileSync("navidad.html", "utf8")
    .replace('href="css/navidad.css"', 'href="navidad.css"')
    .replace('src="audio/navidad.mp3"', 'src="navidad.mp3"')
    .replace('src="src/inicio.js"', 'src="inicio.js"')
    .replace('data-entry="dist/village.js"', 'data-entry="village.js"');
  writeFileSync("dist/index.html", html);
  copyFileSync("css/navidad.css", "dist/navidad.css");
  copyFileSync("src/inicio.js", "dist/inicio.js");
  copyFileSync("audio/navidad.mp3", "dist/navidad.mp3");
  copyFileSync("three.LICENSE.txt", "dist/three.LICENSE.txt");

  if (!existsSync("sitio-web/.openai/hosting.json")) return;
  mkdirSync("sitio-web/dist", { recursive: true });
  for (const file of [
    "index.html",
    "navidad.css",
    "inicio.js",
    "village.js",
    "navidad.mp3",
    "three.LICENSE.txt",
  ]) {
    copyFileSync(`dist/${file}`, `sitio-web/${file}`);
    copyFileSync(`dist/${file}`, `sitio-web/dist/${file}`);
  }
}

// Desarrollo con módulos y compilación clásica para abrir desde file://.
export default defineConfig({
  // inicio.js inyecta la entrada tras verificar WebGL. Vite necesita conocerla
  // antes de que el navegador haga la primera petición de módulos.
  optimizeDeps: { entries: ["src/navidad.js"] },
  assetsInclude: ["**/*.glb", "**/*.gltf"],
  plugins: [
    { name: "preparar-sitio", apply: "build", writeBundle: prepareSite },
    {
      name: "entrada-local",
      apply: "serve",
      transformIndexHtml: {
        order: "pre",
        handler: (html) =>
          html.replace(
            'data-entry="dist/village.js"',
            'data-entry="/src/navidad.js" data-module="true"',
          ),
      },
    },
  ],
  build: {
    lib: {
      entry: "src/navidad.js",
      name: "ChristmasVillage",
      formats: ["iife"],
      fileName: () => "village.js",
    },
    emptyOutDir: false,
  },
});
