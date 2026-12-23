import React, { useState } from "react";
import { setMotionPaused } from "../../scene/Scene";

export const Contact = () => {
  const [paused, setPaused] = useState(false);
  return (
    <section id="contact" className="chapter contact" data-chapter data-scene="envelope" aria-labelledby="contact-heading">
      <div className="copy" data-copy data-ink="light">
        <h2 id="contact-heading">Let’s get in touch</h2>
        <p className="lede">This could be the start of something great.</p>
        <div className="actions"><a className="button" href="mailto:arjitagarwal123@gmail.com">Email me</a></div>
        <ul className="socials">
          <li><a className="text-link" href="https://www.linkedin.com/in/arjitagarwal123/" target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a className="text-link" href="https://github.com/Cynamide/" target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a className="text-link" href="https://www.instagram.com/cynamide_/" target="_blank" rel="noreferrer">Instagram</a></li>
        </ul>
        <button type="button" className="motion-toggle" aria-pressed={paused} onClick={() => { setMotionPaused(!paused); setPaused(!paused); }}>{paused ? "Resume background motion" : "Pause background motion"}</button>
      </div>
    </section>
  );
};
