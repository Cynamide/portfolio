import React from "react";
import { posts } from "../../blog/posts";
import { groups, noteHref } from "../../blog/mlNotes";

export const Blog = () => (
  <section id="blog" className="chapter" data-chapter data-scene="chip" aria-labelledby="blog-heading">
    <div className="copy" data-copy data-ink="light">
      <h2 id="blog-heading">Notes on how models run</h2>
      <p>I write interactive notes as I explore how machine learning systems are designed and built.</p>
      <ul className="note-links">{groups.flatMap(group => group.notes.map(note => <li key={note.slug}><a href={noteHref(group, note)}>{note.title}</a></li>))}</ul>
      <a className="button" href="/blog/ml-systems">Explore ML Systems</a>
      {posts.length > 0 && <div className="posts">{[...posts].sort((a, b) => b.date.localeCompare(a.date)).map(post => (
        <details key={post.slug} id={`post-${post.slug}`}>
          <summary><strong>{post.title}</strong><time dateTime={post.date}>{post.date}</time><span>{post.summary}</span></summary>
          {post.content.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </details>
      ))}</div>}
    </div>
  </section>
);
