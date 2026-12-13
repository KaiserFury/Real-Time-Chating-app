import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router-dom";
import AuthTransition from "../components/AuthTransition";
import { createMapArt } from "./mapArt";
import { drawVoyage, phase } from "./voyage";
import "./landing.css";

const stops = [
  {
    title: <>From <em>You</em> to <em>Me</em></>,
    body: "Chat instantly with a friend. Only the two of you can read your messages.",
  },
  {
    title: <>Just the <em>two of you</em></>,
    body: "Send a friend request to start. Your friend can accept it or turn it down.",
  },
  {
    title: <>A message <em>sets sail</em></>,
    body: "Your message arrives instantly. There’s no need to refresh the page.",
  },
  {
    title: <>There when you <em>return</em></>,
    body: "Every message is saved, even if a friend goes offline. Only you and that friend can read the conversation.",
  },
  {
    title: <>Start your <em>chat</em></>,
    body: "Log in securely to your own account. Your conversations stay private between you and each friend.",
  },
];

function animate(root, art) {
  const stage = root.querySelector(".voyage-stage");
  const canvas = stage.querySelector("canvas");
  const context = canvas.getContext("2d");
  const captions = stage.querySelectorAll("section");
  const hint = stage.querySelector(".voyage-hint");
  const actions = stage.querySelector(".voyage-actions");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame;

  function paint() {
    frame = null;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const distance = Math.max(1, root.offsetHeight - height);
    const progress = motion.matches ? 1 : Math.max(0, Math.min(1, -root.getBoundingClientRect().top / distance));
    const stop = drawVoyage(context, art, width, height, progress);
    captions.forEach((caption, i) => {
      const opacity = phase(stop[i] - (stop[i + 1] ?? 0), .48, 1);
      caption.style.opacity = opacity;
      caption.style.transform = `translateY(${(1 - opacity) * (stop[i] < 1 ? 16 : -16)}px)`;
      caption.setAttribute("aria-hidden", opacity < 0.5);
    });
    hint.style.opacity = 1 - phase(progress, 0, .055);
    hint.inert = progress > .05;
    actions.inert = progress < .91;
    actions.style.opacity = phase(progress, .9, .975);
    actions.style.transform = `translateY(${(1 - phase(progress, .87, .975)) * 32}vh)`;
  }
  function schedule() {
    if (frame == null) frame = requestAnimationFrame(paint);
  }
  paint();
  document.fonts.ready.then(() => {
    if (root.isConnected && !root.inert) schedule();
  });
  const observer = new ResizeObserver(schedule);
  observer.observe(stage);
  motion.addEventListener("change", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  return () => {
    observer.disconnect();
    motion.removeEventListener("change", schedule);
    window.removeEventListener("scroll", schedule);
    cancelAnimationFrame(frame);
  };
}

export default function Landing() {
  const root = useRef(null);
  const background = useRef(null);
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  const home = pathname === "/";
  const [trip, setTrip] = useState(null);
  const [art] = useState(createMapArt);
  const [textures] = useState(() => ({
    "--ruled": `url(${art.formPaper.toDataURL()})`,
    "--note": `url(${art.papers[1].toDataURL()})`,
    "--compass": `url(${art.compass.toDataURL()})`,
    "--island": `url(${art.island.toDataURL()})`,
  }));
  const active = navigation === "PUSH" && trip?.to === pathname;
  useLayoutEffect(() => {
    background.current.getContext("2d").drawImage(art.parchment, 0, 0);
  }, [art]);
  const finish = useCallback(() => {
    setTrip(null);
    document.querySelector(".auth-sheet h1")?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    if (home) return animate(root.current, art);
    window.scrollTo(0, 0);
  }, [home, art, pathname]);

  function start(event) {
    const link = event.target.closest("a");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    let duration = 2000;
    try {
      if (sessionStorage.getItem("boltchat:paper")) duration = 500;
      sessionStorage.setItem("boltchat:paper", "played");
    } catch {
      // Storage can be unavailable in private browsing.
    }
    const fade = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTrip({ to: link.pathname, duration: fade ? 180 : duration, fade });
  }
  return (
    <div className={`guest-map${active ? " crossing" : ""}`} style={textures}>
      <canvas className="map-paper" aria-hidden="true" ref={background}
        width={art.parchment.width} height={art.parchment.height} />
      {(home || active) && <main className="voyage" ref={root} inert={!home} onClickCapture={start}>
        <div className="voyage-stage">
          <canvas aria-hidden="true" />
          <header>
            <span className="voyage-brand">
              <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 3 5 26l16-2z" fill="currentColor" />
                <path d="M25 9v15l13 2zM3 29q19 4 38-1l-6 7H10z" fill="#b14a2e" />
                <path d="M4 39q5-3 10 0t10 0 10 0 8 0" />
              </svg>
              BoltChat
            </span>
            <nav aria-label="Account"><Link to="/login">Login</Link><Link to="/register">Register</Link></nav>
          </header>
          {stops.map(({title,body}, i) => (
            <section className={`voyage-copy stop-${i}`} key={body}>
              {i === 0 ? <h1>{title}</h1> : <h2>{title}</h2>}
              <p>{body}</p>
              {i === 4 && <p className="voyage-soon"><strong>Coming soon</strong> · Group chats, online and typing status, voice and video calls.</p>}
            </section>
          ))}
          <button className="voyage-hint" onClick={() => window.scrollTo({
            top: (root.current.offsetHeight - root.current.firstElementChild.offsetHeight) * .2,
            behavior: "smooth",
          })}>
            Scroll to explore
            <svg width="24" height="27" viewBox="0 0 24 27" aria-hidden="true">
              <path d="M12 2q-1 13 0 21M5 16l7 8 7-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="voyage-actions">
            <Link to="/register">Register</Link>
            <Link to="/login">Login</Link>
          </div>
        </div>
      </main>}
      {!home && <div className="auth-scene" inert={active}>
        <Link className="voyage-brand" to="/">BoltChat</Link>
        <Outlet />
      </div>}
      <AuthTransition trip={active ? trip : null} preload={home} finish={finish} />
    </div>
  );
}
