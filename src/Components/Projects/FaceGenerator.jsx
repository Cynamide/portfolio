import React, { useEffect, useRef, useState } from "react";
import { showFace } from "../../scene/Scene";

let model = null;
const SIZE = 64;

/** Runs the trained WGAN-GP generator in the visitor's browser. TensorFlow.js and the model load on first use. */
export const FaceGenerator = () => {
  const [state, setState] = useState("idle");
  const [count, setCount] = useState(0);
  const canvas = useRef(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const generate = async () => {
    setState(model ? "drawing" : "loading");
    try {
      const tf = await import("@tensorflow/tfjs");
      if (!model) model = await tf.loadLayersModel("/tfjs/gan/model.json");
      const output = tf.tidy(() => model.predict(tf.randomNormal([1, 1, 1, 128])).reshape([SIZE, SIZE, 3]).add(1).mul(127.5).clipByValue(0, 255));
      const values = await output.data(); output.dispose();
      if (!alive.current || !canvas.current) return;
      const context = canvas.current.getContext("2d"), image = context.createImageData(SIZE, SIZE);
      for (let i = 0; i < SIZE * SIZE; i++) { image.data[i * 4] = values[i * 3]; image.data[i * 4 + 1] = values[i * 3 + 1]; image.data[i * 4 + 2] = values[i * 3 + 2]; image.data[i * 4 + 3] = 255; }
      context.putImageData(image, 0, 0);
      showFace(canvas.current); setCount(value => value + 1); setState("done");
    } catch (error) { if (alive.current) setState("error"); }
  };
  const busy = state === "loading" || state === "drawing";
  const message = { idle: "Runs in your browser. The first face downloads the model, about 15 MB.", loading: "Downloading the model, about 15 MB…", drawing: "Drawing…", done: "Drawn just now by the model, at its real 64 × 64 size.", error: "The model could not be loaded. Check your connection and try again." }[state];
  return (
    <div className="generator">
      <button type="button" className="button" onClick={generate} disabled={busy}>{busy ? "Drawing a face…" : count ? "Draw another face" : "Try it out"}</button>
      <div className="generator-result">
        <canvas ref={canvas} width={SIZE} height={SIZE} hidden={!count} role="img" aria-label={`Generated anime face number ${count}`} />
        <p className="note" role="status">{message}</p>
      </div>
    </div>
  );
};
