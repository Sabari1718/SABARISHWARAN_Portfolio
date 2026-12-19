"use client";

import { createRoot, extend, type RootState } from "@react-three/fiber";
import { Sphere } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Group, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer, MathUtils } from "three";
import { chamber, chamberVertex, glass, glassVertex } from "./portal-shaders";

extend({ Group, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry });

export function mountFlight(host: HTMLElement, lite: boolean) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0";
  const gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
  const bloom = !lite && gl.extensions.has("EXT_color_buffer_float");
  // Pass these through material constructors so both shaders share live uniforms.
  const uniforms = { t: { value: 0 }, aspect: { value: 1 }, roll: { value: 0 }, orb: { value: new Vector3() } };
  const root = createRoot(canvas);
  const aim = new Vector3(), projected = new Vector3();
  let state: RootState | undefined, sphere: Mesh | null = null;
  let stopped = false, broken = false;
  gl.debug.onShaderError = () => { broken = true; };
  host.append(canvas);
  const size = () => ({ width: host.clientWidth, height: host.clientHeight, top: 0, left: 0 });
  const ratio = () => Math.min(devicePixelRatio, Math.sqrt((lite ? 370000 : 970000) / Math.max(1,host.clientWidth*host.clientHeight)));
  const observer = new ResizeObserver(() => {
    state?.setDpr(ratio());
    state?.setSize(host.clientWidth,host.clientHeight);
  });
  observer.observe(host);
  void root.configure({
    gl, size: size(), dpr: ratio(), frameloop: "never", flat: true,
    camera: { fov: 44, near: .05, far: 100 }, onCreated: s => { state = s; },
  }).then(() => {
    if (stopped) return;
    root.render(<>
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[2,2]} />
        <shaderMaterial args={[{ uniforms }]} vertexShader={chamberVertex} fragmentShader={chamber} depthWrite={false} depthTest={false} />
      </mesh>
      <Sphere ref={el => { sphere = el; }} args={[1,lite ? 40 : 72,lite ? 28 : 48]}>
        <shaderMaterial args={[{ uniforms }]} vertexShader={glassVertex} fragmentShader={glass} />
      </Sphere>
      {bloom && <EffectComposer multisampling={0}>
        <Bloom mipmapBlur levels={4} intensity={.57} luminanceThreshold={.56} luminanceSmoothing={.2} />
      </EffectComposer>}
    </>);
  }).catch(() => { broken = true; });

  return {
    draw(t: number) {
      if (!state || !sphere || broken || gl.getContext().isContextLost()) {
        canvas.style.opacity = "0";
        return false;
      }
      const { camera, size } = state;
      const aspect = size.width / size.height;
      const ease = (a: number,b: number) => MathUtils.smoothstep(t,a,b);
      const bank = ease(2.22,3.28)-ease(3.74,4.74);
      const fly = ease(2.57,4.41);
      const roll = .49*bank-.13*ease(4.03,4.52)*(1-ease(4.52,4.92));
      const x = Math.min(aspect,1.55)*(.05*Math.sin(t*2.)+bank*(fly-.49)*.66);
      const y = .1*ease(1.23,2.28)-.21*bank+.14*fly*bank;
      const distance = 4+2.4*ease(1.35,2.38)-3.55*bank+5.6*fly;
      const z = -t*3.3;
      camera.position.set(.7*Math.sin(t*1.64),.46*Math.sin(t*2.4),z+distance);
      camera.lookAt(aim.set(0,0,z));
      camera.rotateZ(roll);
      camera.updateMatrixWorld();
      sphere.position.set(x*distance*.808,y*distance*.808,-distance).applyMatrix4(camera.matrixWorld);
      const radius = .34*Math.min(1,aspect*1.5)*ease(.63,1.18)*(1-ease(4.19,4.79));
      sphere.visible = radius > .001;
      sphere.scale.setScalar(radius);
      projected.copy(sphere.position).project(camera);
      uniforms.orb.value.set(projected.x*aspect*.5,projected.y*.5,radius);
      uniforms.t.value = t;
      uniforms.roll.value = roll;
      uniforms.aspect.value = aspect;
      state.advance(t,false);
      canvas.style.opacity = broken ? "0" : "1";
      return !broken;
    },
    dispose() {
      stopped = true;
      observer.disconnect();
      // Fiber releases the context on unmount. Dispose the renderer we supplied.
      root.unmount();
      gl.dispose();
      canvas.remove();
    },
  };
}
