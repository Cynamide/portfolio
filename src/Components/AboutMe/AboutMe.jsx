import React from "react";

const skills = [
  ["Languages", "Python, TypeScript, JavaScript, Go, SQL, Java"],
  ["Frameworks and libraries", "React, Next.js, Vue, Node.js, NestJS, FastAPI, TensorFlow, PyTorch, LangChain, Playwright, Jest"],
  ["DevOps", "Docker, Kubernetes, Helm, AWS, Jenkins, GitHub Actions"],
  ["Databases", "PostgreSQL, Redis, MongoDB, SQLite"],
];

export const AboutMe = () => (
  <section id="aboutme" className="chapter about" data-chapter data-wide aria-labelledby="about-heading">
    <div className="about-inner" data-copy data-ink="light">
      <div className="about-story">
        <h2 id="about-heading">About me</h2>
        <p>I completed my Master of Computer Science at North Carolina State University. I have worked on AI products, research software and network testing infrastructure.</p>
        <p>I like learning new concepts and turning them into tools people can use. My projects include work in computer vision, reinforcement learning and evaluating language models.</p>
        <p>Away from the keyboard I am at the gym, out for a walk, reading a book, or playing video games with friends.</p>
      </div>
      <img src="/profile-current.jpeg" width="400" height="400" loading="lazy" alt="Arjit Agarwal smiling on a coastal bluff at dusk" />
      <dl id="techiknow" className="skills">{skills.map(([name, list]) => <div key={name}><dt>{name}</dt><dd>{list}</dd></div>)}</dl>
    </div>
  </section>
);
