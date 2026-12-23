import React, { useEffect, useRef, useState } from "react";

const recordings = [
  { title: "Lunar Lander", url: "https://github.com/Cynamide/Lunar-lander", src: "/videos/lander.webm", ratio: "586 / 398", description: "A deep Q-learning agent trained to land in the LunarLander simulation with experience replay and epsilon-greedy exploration.", stack: "TensorFlow, NumPy, OpenAI Gym" },
  { title: "RL Games", url: "https://github.com/Cynamide/RL_Games", src: "/videos/rl_games.webm", ratio: "2 / 1", description: "A reinforcement learning agent built for the IIT Madras Shaastra hackathon, where I finished second. The agent combines deep Q-learning and minimax.", stack: "TensorFlow, OpenAI Gym, Matplotlib" },
  { title: "Customer Detection", url: "https://github.com/Cynamide/customer_detection", src: "/videos/customer-detection.mp4", ratio: "5 / 4", description: "A computer vision system that detects and tracks people interacting with products in video. Built for the Tractor Supply AI/ML Hackathon.", stack: "TensorFlow, YOLOv4, DeepSORT" },
  { title: "Image Segmentation", url: "https://github.com/Cynamide/Image-Segmentation", src: "/videos/image-segmentation.mp4", ratio: "11 / 20", description: "An image segmentation model built using U-Net and a MobileNetV2 encoder to produce masks from input images.", stack: "TensorFlow, NumPy, Matplotlib" },
];

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Recordings = () => {
  const [selected, setSelected] = useState(0);
  const [held, setHeld] = useState(prefersStill); // paused by the visitor, their settings or their browser
  const video = useRef(null);
  const item = recordings[selected];
  useEffect(() => {
    const el = video.current;
    if (!el || held || !window.IntersectionObserver) return undefined;
    const watcher = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) el.play()?.catch(error => { if (error.name === "NotAllowedError") setHeld(true); }); else el.pause(); }, { threshold: .35 });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [selected, held]);
  const choose = index => { setSelected(index); setHeld(prefersStill()); };
  const toggle = () => { if (held) video.current?.play()?.catch(() => {}); else video.current?.pause(); setHeld(!held); };
  return (
    <article className="chapter recordings" data-chapter data-wide aria-labelledby="recordings-heading">
      <div className="recordings-inner" data-copy data-ink="light">
        <div className="recordings-copy">
          <h3 id="recordings-heading">Models that see and play</h3>
          <div className="recordings-list" role="group" aria-label="Choose a recording">
            {recordings.map((r, i) => <button type="button" key={r.title} aria-pressed={i === selected} onClick={() => choose(i)}>{r.title}</button>)}
          </div>
          <div className="recordings-detail" key={item.title}>
            <p>{item.description}</p>
            <p className="stack">{item.stack}</p>
            <a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.title} on GitHub</a>
          </div>
        </div>
        <div className="recordings-screen">
          <button type="button" className={`recording${held ? " is-held" : ""}`} aria-label={`${held ? "Play" : "Pause"} the ${item.title} recording`} onClick={toggle} style={{ aspectRatio: item.ratio }} data-tall={item.src.includes("segmentation") || undefined}>
            <video key={item.src} ref={video} src={item.src} muted loop playsInline disablePictureInPicture preload="metadata" />
            <svg className="recording-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7Z" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
    </article>
  );
};
