import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { scene } from "./motor.js";

// Las exportaciones de Blender conservan sus coordenadas dentro del valle.
// Vite incorpora los archivos autónomos al paquete para que funcionen sin servidor.
const models = import.meta.glob("../modelos/*.{glb,gltf}", {
  eager: true,
  query: "?inline",
  import: "default",
});
export async function loadModels() {
  const loader = new GLTFLoader();
  for (const [path, url] of Object.entries(models)) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    try {
      const model = await loader.loadAsync(url);
      scene.add(model.scene);
    } catch (error) {
      console.warn("No se pudo incorporar el modelo opcional", path, error);
    }
  }
}
