import { createRoot, extend } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, UnsignedByteType } from "three";
import { palette } from "@/data/theme";

extend({ Group, Mesh, PlaneGeometry, ShaderMaterial });

const gridRed = new Color(palette.red);

const vertexShader = `
  varying vec3 world;
  varying float depth;
  varying float pitch;
  void main() {
    float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
    pitch = clamp(0.39 * aspect, 0.18, 0.56);
    world = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 view = viewMatrix * vec4(world, 1.0);
    depth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

// Two continuous planes. Distances in raster pixels keep the receding filaments
// stable at oblique angles. The junctions catch more light than the wires.
const fragmentShader = `
  varying vec3 world;
  varying float depth;
  varying float pitch;
  void main() {
    vec2 cell = world.xz / vec2(pitch, 0.52);
    vec2 dist = abs(fract(cell + 0.5) - 0.5);
    vec2 px = dist / max(fwidth(cell), vec2(0.0001));
    float line = min(px.x, px.y);
    float r = length(px);
    float nearLight = 2.16 / max(depth, 2.16);
    float fog = 1.0 - smoothstep(3.0, 7.9, depth);
    float filament = 1.0 - smoothstep(0.06, 0.95, line);
    float core = 1.0 - smoothstep(0.6, 1.2 + 2.1 * nearLight, r);
    float glow = 0.034 * exp(-line * 0.48) + 0.21 * exp(-r * 0.31);
    float light = (0.32 * filament + 1.55 * core + glow) * fog * nearLight;
    light *= world.y > 0.0 ? 0.58 : 1.0;
    vec3 color = vec3(${gridRed.r}, ${gridRed.g}, ${gridRed.b}) * light;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export async function createGrid(canvas: HTMLCanvasElement, width: number, height: number, lite: boolean) {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!context) return null;

  const root = createRoot(canvas);
  try {
    await root.configure({
      gl: { context, alpha: false, antialias: false },
      camera: { position: [0, 0, 0], fov: 60, near: 0.1, far: 10 },
      flat: true,
      frameloop: "never",
      dpr: 1,
      size: { width, height, top: 0, left: 0 },
    });
    const store = root.render(
      <>
        {[-1.25, 1.25].map(y => (
          <mesh key={y} position={[0, y, -8]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[100, 32]} />
            <shaderMaterial side={DoubleSide} vertexShader={vertexShader} fragmentShader={fragmentShader} />
          </mesh>
        ))}
        {/* On touch and low-power devices the shader already renders the local glow in one pass. */}
        {!lite && (
          <EffectComposer multisampling={0} frameBufferType={UnsignedByteType} depthBuffer={false}>
            <Bloom luminanceThreshold={0.085} luminanceSmoothing={0.08} intensity={0.65} resolutionScale={0.4} />
          </EffectComposer>
        )}
      </>,
    );
    return {
      draw(time: number, travel: number, w: number, h: number) {
        const state = store.getState();
        if (state.size.width !== w || state.size.height !== h) state.setSize(w, h);
        state.camera.position.z = -travel;
        state.advance(time, false);
      },
      dispose: () => root.unmount(),
    };
  } catch (error) {
    root.unmount();
    throw error;
  }
}
