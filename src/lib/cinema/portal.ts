import type { Shot } from "./shot";

export const preloadFlight = () => import("./portal-scene");

// A lightweight drawing also covers slow module downloads and context loss.
function fallback(canvas: HTMLCanvasElement, t: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = "#080808";
  ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(w/2,h/2);
  ctx.rotate(.42*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-2.2)/2.35))));
  ctx.globalAlpha = Math.min(1,t*1.5,Math.max(0,4.68-t));
  for (let i=-12;i<=12;i++) {
    const x = (i+.35*Math.sin(t+i)) * Math.min(w,h)*.13;
    const glow = ctx.createLinearGradient(x-14,0,x+14,0);
    glow.addColorStop(0,"#83101000");
    glow.addColorStop(.48,"#E5091477");
    glow.addColorStop(.5,"#FFB8B8");
    glow.addColorStop(.52,"#FF243877");
    glow.addColorStop(1,"#83101000");
    ctx.fillStyle=glow;
    ctx.fillRect(x-14,-h,28,h*2);
  }
  const x=Math.sin(t*2)*w*.13, y=Math.cos(t*2.5)*h*.1;
  const r=Math.min(w,h)*.1*Math.max(0,Math.min(1,(t-.6)*2,4.8-t));
  if (r>0) {
    ctx.shadowColor="#E50914";
    ctx.shadowBlur=18;
    const glass=ctx.createRadialGradient(x-r*.24,y-r*.3,0,x,y,r);
    ["#FFB8B8","#831010","#080808","#831010","#FF2438","#FFB8B8"].forEach((c,i)=>glass.addColorStop([0,.16,.52,.85,.94,1][i],c));
    ctx.fillStyle=glass;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha=Math.max(0,Math.min(1,(t-4)*1.4));
  ctx.fillStyle="#FFB8B8";
  ctx.shadowColor="#FF2438";
  ctx.shadowBlur=20;
  ctx.fillRect(0,h/2,w,2);
  ctx.shadowBlur=0;
  ctx.globalAlpha=1;
}

export function flight(shot: Shot, host: HTMLElement, lite: boolean, skip: () => void) {
  const backup = document.createElement("canvas");
  backup.width = Math.round(640*innerWidth/innerHeight);
  backup.height = 640;
  backup.style.cssText = "width:100%;height:100%";
  host.append(backup);
  let renderer: ReturnType<typeof import("./portal-scene").mountFlight> | undefined;
  if (typeof WebGL2RenderingContext !== "undefined") {
    void preloadFlight().then(module => {
      if (!shot.ended) renderer = module.mountFlight(host,lite);
    }).catch(() => { /* Canvas remains available. */ });
  }
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Skip transition";
  button.style.cssText = "position:fixed;z-index:110;bottom:max(12px,env(safe-area-inset-bottom));right:16px;min-height:44px;color:#ffb8b8;padding:0 16px;background:#080808b3;border:1px solid #831010;border-radius:24px;font-size:12px";
  document.body.append(button);
  button.onclick = skip;
  button.focus({ preventScroll: true });
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      skip();
    }
  };
  window.addEventListener("keydown",key,true);
  shot.onEnd(() => {
    window.removeEventListener("keydown",key,true);
    button.remove();
    renderer?.dispose();
  });
  shot.track(300,5500,p => {
    const t = p*5.5;
    try {
      if (renderer?.draw(t)) return;
    } catch {
      renderer?.dispose();
      renderer = undefined;
    }
    fallback(backup,t);
  });
}
