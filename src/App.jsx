import React, { Suspense, lazy } from "react";
import { Scene } from "./scene/Scene";
import { Navbar } from "./Components/Navbar/Navbar";
import { Landing } from "./Components/Landing/Landing";
import { Projects } from "./Components/Projects/Projects";
import { Experience } from "./Components/Experience/Experience";
import { Blog } from "./Components/Blog/Blog";
import { AboutMe } from "./Components/AboutMe/AboutMe";
import { Contact } from "./Components/Contact/Contact";

const MLSystems = lazy(() => import("./Components/Blog/MLSystems").then(module => ({ default: module.MLSystems })));

function App() {
  if (/^\/blog\/ml-systems(?:\/|$)/.test(window.location.pathname)) {
    return <div className="App ml-reader-app"><Suspense fallback={null}><MLSystems /></Suspense></div>;
  }
  return (
    <div className="App home">
      <a className="skip-link" href="#projects">Skip to projects</a>
      <Scene />
      <Navbar />
      <main>
        <Landing />
        <Projects />
        <Experience />
        <Blog />
        <AboutMe />
        <Contact />
      </main>
    </div>
  );
}

export default App;
