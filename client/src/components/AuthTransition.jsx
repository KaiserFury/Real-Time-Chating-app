import { useEffect, useRef } from "react";
import { phase } from "../pages/voyage";

const urls = import.meta.glob("../../../public/crumple/c_*.webp", {
  eager: true, query: "?url", import: "default",
});

function loadFrames() {
  return Promise.all(Object.keys(urls).sort().map(async key => {
    const image = new Image();
    image.src = urls[key];
    await image.decode();
    return image;
  }));
}

function ballBounds(image) {
  const sample = document.createElement("canvas");
  const { width, height } = image;
  sample.width = width;
  sample.height = height;
  const g = sample.getContext("2d");
  g.drawImage(image, 0, 0);
  const pixels = g.getImageData(0, 0, width, height).data;
  let left = width, right = 0, top = height, bottom = 0;
  for (let i = 0; i < width * height; i++) {
    if (!pixels[i * 4 + 3]) continue;
    const x = i % width, y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return [left, top, right - left + 1, bottom - top + 1];
}

function draw(g, frames, bounds, note, t) {
  const w = g.canvas.width, h = g.canvas.height;
  const mobile = w < 760;
  const last = frames.length - 1;
  const size = Math.min(w, h * 16 / 9);
  const ball = size * bounds[2] / frames[last].width;
  const flight = phase(t, .4, .765);
  const open = phase(t, .765, .985);
  const targetX = note.left + note.width / 2, targetY = note.top + note.height / 2;
  g.clearRect(0, 0, w, h);
  g.save();
  if (t < .4) {
    const p = phase(t, .075, .4);
    const width = w / .9 + (size - w / .9) * p;
    const height = h / .9 + (size * 9 / 16 - h / .9) * p;
    g.globalAlpha = phase(t, .04, .1);
    g.drawImage(frames[Math.round(last * p)], (w-width)/2, (h-height)/2, width, height);
  } else if (mobile || t < .765) {
    const first = flight < .57;
    const arc = first ? flight / .57 : Math.min(1, (flight - .57) / .35);
    const lift = 4 * arc * (1-arc) * h * (first ? .18 : .085);
    const x = mobile ? w/2 + (w/2 - ball/2) * (first ? arc : 1 - arc*.45)
      : w/2 + (targetX-w/2) * flight;
    const floor = mobile ? h * (.5 + .17 * flight) : h/2 + (targetY-h/2) * flight;
    const squash = .2 * Math.max(0, 1 - Math.abs(flight-.57)*14, 1 - Math.abs(flight-.92)*14);
    const scale = mobile ? 1-phase(t,.745,.81) : 1 + (note.width/.9/size-1)*flight;
    const diameter = ball * scale;
    g.translate(x, floor + diameter/2);
    g.fillStyle = "rgba(61,36,12,.24)";
    g.filter = "blur(6px)";
    g.beginPath();
    g.ellipse(0,0,diameter*.46,diameter*.075,0,0,Math.PI*2);
    g.fill();
    g.filter = "none";
    g.translate(0, -lift-diameter*(1-squash)/2);
    g.scale(1+squash,1-squash);
    g.rotate(flight * Math.PI * 2);
    g.drawImage(frames[last], ...bounds, -diameter/2,-diameter/2,diameter,diameter);
  } else {
    const width = note.width/.9;
    const height = width*9/16 + (note.height/.9-width*9/16)*open;
    g.globalAlpha = 1-phase(t,.92,.99);
    g.drawImage(frames[Math.round(last*(1-open))],targetX-width/2,targetY-height/2,width,height);
  }
  g.restore();
}

export default function AuthTransition({ trip, preload, finish }) {
  const canvas = useRef(null);
  const images = useRef(null);
  useEffect(() => {
    if (preload && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      images.current ??= loadFrames().catch(() => null);
    }
  }, [preload]);
  useEffect(() => {
    if (!trip) return;
    const layer = canvas.current;
    const root = layer.closest(".guest-map");
    const note = root.querySelector(".auth-note");
    const g = layer.getContext("2d");
    let request, frames, bounds, start, timeout;
    let cancelled = false;
    function begin(loaded) {
      if (cancelled || start !== undefined) return;
      clearTimeout(timeout);
      if (loaded?.length) {
        frames = loaded;
        bounds = ballBounds(frames.at(-1));
      }
      start = performance.now();
      request = requestAnimationFrame(paint);
    }
    function paint(now) {
      const fade = !frames;
      const t = Math.max(0, Math.min(1, (now-start)/(fade ? 180 : trip.duration)));
      root.style.setProperty("--out", 1-phase(t,0,fade ? .6 : .1));
      root.style.setProperty("--fold", fade ? 1 : phase(t,.49,.78));
      root.style.setProperty("--form", fade ? phase(t,.25,1) : phase(t,.48,.58));
      root.style.setProperty("--write", fade ? 1 : phase(t,.66,.92));
      root.style.setProperty("--unfold", fade ? phase(t,.25,1) : phase(t,.9,.99));
      if (!fade) {
        if (layer.width !== innerWidth || layer.height !== innerHeight) {
          layer.width = innerWidth;
          layer.height = innerHeight;
        }
        draw(g,frames,bounds,note.getBoundingClientRect(),t);
      }
      if (t === 1) finish();
      else request = requestAnimationFrame(paint);
    }
    if (trip.fade) begin();
    else {
      timeout = setTimeout(begin, 750);
      images.current ??= loadFrames().catch(() => null);
      images.current.then(begin);
    }
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      cancelAnimationFrame(request);
      for (const name of ["out","fold","form","write","unfold"]) root.style.removeProperty("--"+name);
    };
  }, [trip, finish]);
  if (!trip) return null;
  return <>
    <canvas className="paper-flight" ref={canvas} aria-hidden="true" />
    <button className="paper-skip" onClick={finish}>Skip</button>
  </>;
}
