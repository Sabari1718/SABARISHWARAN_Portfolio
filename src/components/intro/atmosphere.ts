// A seamless density field shared by the background, the WebGL reveal and
// the Canvas fallback. Generate once per opening, never in the frame loop.
function densityField() {
  const field = document.createElement("canvas");
  field.width = field.height = 512;
  const ctx = field.getContext("2d")!;
  const noise = document.createElement("canvas");
  const src = noise.getContext("2d")!;
  for (let n = 4; n <= 256; n *= 2) {
    noise.width = noise.height = n + 1;
    const pixels = src.createImageData(n + 1, n + 1);
    for (let y = 0; y <= n; y++) {
      for (let x = 0; x <= n; x++) {
        const i = 4 * (y * (n+1) + x);
        const v = x === n || y === n ? pixels.data[4 * ((y%n)*(n+1) + x%n)] : Math.random() * 255;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = v;
        pixels.data[i+3] = 255;
      }
    }
    src.putImageData(pixels, 0, 0);
    ctx.globalAlpha = n === 4 ? 1 : 0.42 * (8/n) ** 0.55;
    ctx.drawImage(noise, 0.5, 0.5, n, n, 0, 0, 512, 512);
  }
  return field;
}

const fragment = `
precision highp float;
uniform sampler2D density, portrait;
uniform vec2 fit;
uniform float time;
varying vec2 uv;
float cloud(vec2 p) { return texture2D(density, p).r; }
void main() {
  float t = time - 2.6;
  vec2 p = uv - .5;
  vec2 wind = vec2(.025,.135) * t;
  vec2 q = p * .75 + wind;
  vec2 warp = vec2(cloud(q), cloud(q.yx + .35)) - .5;
  float n = cloud(q * 1.35 + warp * .69) * .67
          + cloud(q * 2.8 - warp * .72 + wind) * .33;
  float edge = clamp((n - .5) * 1.6,-.34,.34);
  float dist = length(vec2(p.x * 1.24, p.y + .24));
  float reveal = smoothstep(-.135,.12,(t-.86)*.75 - dist + edge);
  vec2 st = (p - vec2(0., .085 * (1. - smoothstep(.35,2.24,t)))) * fit + .5;
  float blur = .006 * (1. - smoothstep(.84,1.7,t));
  vec4 actor = texture2D(portrait, st) * .4;
  actor += .15 * (texture2D(portrait, st + vec2(blur,0.)) + texture2D(portrait, st - vec2(blur,0.))
                + texture2D(portrait, st + vec2(0.,blur)) + texture2D(portrait, st - vec2(0.,blur)));
  float inside = step(0.,min(st.x,st.y)) * step(max(st.x,st.y),1.);
  float rim = .46 * (1. - smoothstep(1.45,2.63,t)) * max(0., texture2D(portrait, st + vec2(.003,.002)).a - actor.a);
  vec4 color = vec4(actor.rgb * actor.a + vec3(.94,.04,.06) * rim, actor.a + rim);
  color *= reveal * inside * (1. - smoothstep(.62,.97,uv.y));
  // A rolling front crosses the chest after the denser central plume parts.
  float front = length(vec2(p.x * 1.32, p.y + t * .31 - .28));
  float plume = smoothstep(.0,.82,t) * (1. - smoothstep(.95,2.62,t));
  float veil = 1. - smoothstep(.9,1.62,t - p.y * .93 - edge);
  float fog = plume * (.45 + .55 * veil) * smoothstep(.23,.69,n)
    * (1. - smoothstep(.22,.62,front - edge*.52))
    * (1. - smoothstep(.32,.5,max(abs(p.x),abs(p.y))));
  vec3 light = mix(vec3(.25,.065,.085), vec3(.99,.80,.70), smoothstep(.32,.84,n));
  gl_FragColor = vec4(light * fog, fog) + color * (1. - fog);
}`;

function shader(canvas: HTMLCanvasElement, field: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram()!;
  const compile = (type: number, code: string) => {
    const stage = gl.createShader(type)!;
    gl.shaderSource(stage, code);
    gl.compileShader(stage);
    gl.attachShader(program, stage);
    gl.deleteShader(stage);
  };
  compile(gl.VERTEX_SHADER, `attribute vec2 pos; varying vec2 uv;
    void main(){gl_Position=vec4(pos,0.,1.);uv=.5+pos*vec2(.5,-.5);}`);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const textures = ["density", "portrait"].map((key, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(gl.getUniformLocation(program,key), i);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, i ? gl.CLAMP_TO_EDGE : gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (!i) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,field);
    return tex;
  });
  const clock = gl.getUniformLocation(program, "time");
  const fit = gl.getUniformLocation(program, "fit");
  let loaded = false;
  return {
    draw(image: HTMLImageElement, time: number) {
      if (gl.isContextLost()) return false;
      if (!loaded) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        const aspect = image.naturalWidth / image.naturalHeight;
        gl.uniform2f(fit, Math.max(1,1/aspect), Math.max(1,aspect));
        loaded = true;
      }
      gl.uniform1f(clock,time);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    },
    dispose() {
      textures.forEach(tex => gl.deleteTexture(tex));
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.useProgram(null);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

// Software path: update only a small alpha matte, then composite at portrait resolution.
function software(canvas: HTMLCanvasElement, field: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const matte = document.createElement("canvas");
  matte.width = matte.height = 128;
  const mask = matte.getContext("2d")!;
  const pixels = mask.createImageData(128,128);
  const noise = field.getContext("2d")!.getImageData(0,0,512,512).data;
  const size = canvas.width;
  return (image: HTMLImageElement, time: number) => {
    const t = time - 2.6;
    const wind = Math.floor(t * 65);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const n = noise[4 * (((4*y + wind) % 512)*512 + x*4)] / 255;
        const distance = Math.sqrt(((x-64)*1.24)**2 + (y-33)**2) / 128;
        pixels.data[4*(y*128+x)+3] = 255 * Math.min(1, Math.max(0, 0.5 + 5*((t-.86)*.75 - distance + (n-.5)*1.65)));
      }
    }
    mask.putImageData(pixels,0,0);
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.clearRect(0,0,size,size);
    ctx.filter = t < 1.55 && size < 400 ? "blur(2px)" : "none";
    ctx.drawImage(image,(size-w)/2,(size-h)/2 + size*.05*Math.max(0,2-t),w,h);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(matte,0,0,size,size);
    ctx.globalCompositeOperation = "source-over";
  };
}

export function atmosphere(stage: HTMLElement, image: HTMLImageElement) {
  const field = densityField();
  const backdrop = stage.querySelector<HTMLCanvasElement>(".so-mist")!;
  const veil = stage.querySelector<HTMLCanvasElement>(".so-veil")!;
  const holder = stage.querySelector<HTMLElement>(".so-exposure")!;
  const source = field.getContext("2d")!.getImageData(0,0,512,512).data;
  const sample = (x: number, y: number) => source[((x & 511) + (y & 511) * 512) * 4];
  for (const layer of [backdrop, veil]) {
    layer.width = layer.height = 512;
    const ctx = layer.getContext("2d")!;
    ctx.drawImage(field,0,0);
    const pixels = ctx.getImageData(0,0,512,512);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      // Warp the two planes in different directions so their eddies never line up.
      const x = (i >> 2) & 511, y = i >> 11;
      const offset = layer === backdrop ? 83 : 201;
      const u = x + (sample(x+offset,y) - 128) * .34;
      const v = Math.max(0, (sample(u, y + (sample(y,x+offset)-128)*.44)-69) / 115);
      data[i] = 155 + 70*v;
      data[i+1] = 40 + 130*v;
      data[i+2] = 45 + 120*v;
      data[i+3] = 255*v*v;
    }
    ctx.putImageData(pixels,0,0);
  }
  const create = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(896, Math.ceil(holder.clientWidth * Math.min(devicePixelRatio,1.25)));
    holder.replaceChildren(canvas);
    return canvas;
  };
  const canvas = create();
  let gpu = shader(canvas,field);
  stage.toggleAttribute("data-software", !gpu);
  let fallback: ReturnType<typeof software> | undefined;
  const dispose = () => {
    gpu?.dispose();
    gpu = undefined;
    fallback = undefined;
    holder.replaceChildren();
  };
  return {
    software: !gpu,
    draw(time: number) {
      if (time < 2.6 || time >= 5.4 || !image.complete || !image.naturalWidth) return;
      if (gpu) {
        try {
          if (gpu.draw(image,time)) return;
        } catch { /* An image upload can fail under browser texture limits. */ }
        gpu.dispose();
        gpu = undefined;
      }
      if (!fallback) {
        const soft = create();
        stage.setAttribute("data-software", "");
        soft.width = soft.height = Math.min(soft.width, 540);
        soft.className = "so-software";
        fallback = software(soft, field);
      }
      fallback(image,time);
    },
    dispose,
  };
}
