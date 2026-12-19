import {
  BufferAttribute, BufferGeometry, Camera, CanvasTexture, DoubleSide, LinearFilter, Mesh,
  PlaneGeometry, Points, RawShaderMaterial, RepeatWrapping, Scene, Vector4, WebGLRenderer,
} from "three";
import type { Painter, Portrait, Region } from "./portrait-data";

const vertex = `
precision highp float;
attribute vec3 position;
uniform vec4 actor;
varying vec2 uv;
void main() {
  uv = position.xy * .5 + .5;
  vec2 screen = actor.xy + uv * actor.zw;
  gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const fragment = `
precision highp float;
uniform sampler2D portrait, density;
uniform float time;
varying vec2 uv;
float cloud(vec2 p) { return texture2D(density,p).r; }
void main() {
  vec2 wind = vec2(.035,.11) * (time - 3.);
  vec2 q = uv * .76 + wind;
  vec2 warp = vec2(cloud(q), cloud(q.yx + .35)) - .5;
  float n = cloud(q * 1.35 + warp * .69) * .67
          + cloud(q * 2.8 - warp * .72 + wind) * .33;
  float edge = clamp((n - .5) * 1.45,-.23,.23);
  float dist = length((uv - vec2(.5,.28)) * vec2(1.16,1.));
  float reveal = smoothstep(-.09,.13,(time-4.02)*1.09 - dist + edge);
  vec2 focus = vec2(.5,.32);
  vec2 sampleUV = focus + (uv-focus) * (1. + .045*(1.-smoothstep(3.,4.92,time)));
  vec4 source = texture2D(portrait,sampleUV);
  float rim = max(0., texture2D(portrait,sampleUV+vec2(.005,.003)).a-source.a);
  float floorMask = 1.-smoothstep(.62,.97,uv.y);
  float outline = smoothstep(3.58,3.95,time);
  float alpha = (source.a + .42*rim) * max(outline,reveal) * floorMask;
  vec3 tint = mix(source.rgb,vec3(.59,.032,.051),rim);
  float sweep = 1.-smoothstep(.0,.17,abs(uv.y+.18*uv.x-(time-3.85)*.97));
  tint = mix(vec3(.026,.009,.013),tint,reveal) + vec3(.095,.043,.025)*sweep*outline;
  // A curl passes across the lower shoulders, clearing the face first.
  float wave = smoothstep(3.4,4.1,time) * (1.-smoothstep(4.18,5.03,time));
  float smoke = wave * smoothstep(.28,.76,n) * .56
    * (1.-smoothstep(.23,.5,length(uv-.5)))
    * smoothstep(.24,.63,uv.y+edge);
  vec3 radiance = mix(vec3(.08,.027,.03),vec3(.63,.41,.36),n);
  gl_FragColor = vec4(mix(tint*alpha,radiance,smoke),alpha+smoke*(1.-alpha));
}`;

const grains = `
precision highp float;
attribute vec3 position;
attribute vec2 origin;
attribute vec4 pigment;
uniform vec4 actor, title;
uniform float time, pitch;
varying vec4 color;
void main() {
  float z = position.z;
  vec2 uv = position.xy;
  vec2 start = title.xy + origin * title.zw;
  vec2 goal = actor.xy + actor.zw * uv;
  float t = smoothstep(2.94 + z*.33,3.68 + uv.y*.41 + z*.27,time);
  float arc = 4.*t*(1.-t);
  float seed = z * 61.;
  vec2 curl = vec2(sin(seed+t*5.),cos(seed*2.+t*4.));
  vec2 p = mix(start,goal,t) + arc * actor.zw * (.13*curl + (uv-.5)*.24);
  float depart = smoothstep(4.12+uv.y*.55,4.74+uv.y*.46,time);
  p += depart*depart * actor.zw * (.12*curl + (uv-.5)*.28);
  float visibility = smoothstep(.02,.7,t) * (1.-depart) * (1.-smoothstep(.6,.97,uv.y));
  // Keep the rising word legible even when the portrait fills a narrow screen.
  float baseline = title.y + title.w;
  visibility *= smoothstep(baseline,baseline+.07*actor.w,p.y);
  vec3 rgb = mix(vec3(.76,.06,.08),pigment.rgb,smoothstep(.35,.95,t));
  color = vec4(rgb, visibility * pigment.a * (.58+.42*z));
  gl_Position = vec4(p * vec2(2.,-2.) + vec2(-1.,1.),0.,1.);
  gl_PointSize = max(1., pitch * (.66+.58*z) * (1.+arc*z));
}`;

export function renderPortrait(canvas: HTMLCanvasElement, data: Portrait, field: HTMLCanvasElement): Painter {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  const scene = new Scene(), camera = new Camera();
  const density = new CanvasTexture(field), portrait = new CanvasTexture(data.raster);
  density.wrapS = density.wrapT = RepeatWrapping;
  for (const texture of [density,portrait]) {
    texture.flipY = false;
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
  }
  const uniforms = {
    actor: { value: new Vector4() }, title: { value: new Vector4() },
    density: { value: density }, portrait: { value: portrait },
    time: { value: 0 }, pitch: { value: 1 },
  };
  const sheet = new Mesh(new PlaneGeometry(2,2), new RawShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms, depthTest: false, side: DoubleSide,
  }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position",new BufferAttribute(data.positions,3));
  geometry.setAttribute("pigment",new BufferAttribute(data.colors,4,true));
  geometry.setAttribute("origin",new BufferAttribute(data.origins,2));
  const points = new Points(geometry,new RawShaderMaterial({
    uniforms, vertexShader: grains, depthTest: false, transparent: true,
    fragmentShader: `precision mediump float;
      varying vec4 color;
      void main() {
        gl_FragColor = vec4(color.rgb,color.a*(1.-smoothstep(.25,.51,length(gl_PointCoord-.5))));
      }`,
  }));
  points.frustumCulled = sheet.frustumCulled = false;
  scene.add(sheet,points);
  const assign = (v: Vector4, b: Region) => v.set(b.x,b.y,b.w,b.h);
  let broken = false;
  renderer.debug.onShaderError = () => { broken = true; };
  renderer.compile(scene,camera);
  return {
    draw(time, frame) {
      if (broken || renderer.getContext().isContextLost()) throw new Error("Using software portrait");
      if (canvas.width !== frame.width || canvas.height !== frame.height) renderer.setSize(frame.width,frame.height,false);
      uniforms.time.value = time;
      assign(uniforms.actor.value,frame.actor);
      assign(uniforms.title.value,frame.title);
      uniforms.pitch.value = 1.32 * data.step * frame.actor.w * frame.width / data.raster.width;
      points.visible = time < 5.2;
      sheet.visible = time > 3.58;
      renderer.render(scene,camera);
    },
    dispose() {
      for (const layer of [points,sheet]) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
      portrait.dispose();
      density.dispose();
      renderer.dispose();
    },
  };
}
