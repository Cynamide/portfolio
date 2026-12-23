import React from "react";

const roles = [
  { company: "QuiverAI", scene: "vector", title: "Product Engineer", dates: "Apr 2026 – Jul 2026", notes: ["Built the Explore feed and improved the reliability of long-running AI generation workflows.", "Worked on the SVG renderer, fixing streaming interruptions and style collisions. Optimized the final display stage from 10–15 seconds to nearly instant."] },
  { company: "North Carolina State University", scene: "tree", title: "Full Stack Developer", dates: "May 2025 – Apr 2026", notes: ["Built a web platform that brings legacy risk analysis tools together for researchers.", "Created interactive event tree visualizations and added automated tests with Playwright and Jest."] },
  { company: "Ciena", scene: "fibre", title: "Software Engineering Intern, Co-op", dates: "May 2024 – Dec 2024", notes: ["Built a Python testing framework for throughput and packet-loss checks at up to 200 Gbps.", "Automated deployments and nightly stress tests using Kubernetes, Helm, PostgreSQL and Grafana."] },
  { company: "Bitglaze Technologies", scene: "pipeline", title: "Full Stack Engineer Intern", dates: "Apr 2021 – Jun 2023", notes: ["Built a no-code MLOps platform with React, TypeScript, Node.js and NestJS for model training and evaluation pipelines.", "Built a Python library that let customers run models they created on the platform."] },
];

export const Experience = () => (
  <section id="experience" aria-labelledby="experience-heading">
    <h2 id="experience-heading" className="visually-hidden">Experience</h2>
    {roles.map(role => (
      <article className="chapter role" data-chapter data-scene={role.scene} key={role.company}>
        <div className="copy" data-copy data-ink="light">
          <h3>{role.company}</h3>
          <p className="role-line"><strong>{role.title}</strong><span>{role.dates}</span></p>
          <ul>{role.notes.map(note => <li key={note}>{note}</li>)}</ul>
        </div>
      </article>
    ))}
  </section>
);
