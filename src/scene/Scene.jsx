import React, { useEffect, useRef } from 'react';
import { getTheme, onThemeChange } from '../theme';
import { guideScroll } from './guide';

let active = null;
/** Hands a generated face (any drawable image) to the grains, if the scene is running. */
export const showFace = image => active?.showFace(image);

/** Stops the ambient drift. Scrolling still moves the camera. */
export const setMotionPaused = value => active?.setPaused(value);

export const Scene = () => {
  const canvas = useRef(null);
  useEffect(() => guideScroll(), []);
  useEffect(() => {
    const root = document.documentElement;
    if (!window.WebGL2RenderingContext) { root.classList.add('no-scene'); return () => root.classList.remove('no-scene'); }
    let cancelled = false, scene = null;
    import('./engine').then(({ createScene }) => {
      if (cancelled) return;
      try {
        scene = createScene(canvas.current, {
          chapters: [...document.querySelectorAll('[data-chapter]')],
          night: getTheme() === 'dark',
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
      } catch (error) { console.error('The landscape could not start.', error); }
      if (scene) { active = scene; root.classList.add('has-scene'); } else root.classList.add('no-scene');
    }).catch(() => root.classList.add('no-scene'));
    const unsubscribe = onThemeChange(theme => scene?.setNight(theme === 'dark'));
    return () => { cancelled = true; unsubscribe(); active = null; root.classList.remove('has-scene', 'no-scene'); scene?.destroy(); };
  }, []);
  return <canvas ref={canvas} className="scene" aria-hidden="true" />;
};
