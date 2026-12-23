import { test, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
afterEach(() => { cleanup(); window.history.replaceState({}, '', '/'); vi.restoreAllMocks(); });
test('preserves the portfolio and blog entry', () => {
  render(<App />);
  expect(screen.getByText('QuiverAI')).toBeInTheDocument();
  expect(screen.getByText('LocalEval')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /try it out/i })).toBeInTheDocument();
  expect(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'Blog' })).toHaveAttribute('href', '#blog');
  expect(screen.getByRole('link', { name: /ML Systems/i })).toHaveAttribute('href', '/blog/ml-systems');
  expect([...document.querySelectorAll('main > section')].map(section => section.id)).toEqual(['landing', 'projects', 'experience', 'blog', 'aboutme', 'contact']);
});
test('keeps every project, role, skill and contact link', () => {
  render(<App />);
  ['WGAN-GP', 'LocalEval', 'RAGFlow', 'LLM on Call', 'QuiverAI', 'North Carolina State University', 'Ciena', 'Bitglaze Technologies'].forEach(name => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
  const hrefs = [...document.querySelectorAll('a')].map(link => link.getAttribute('href'));
  ['https://github.com/Cynamide/go-exec-sandbox', 'https://github.com/Cynamide/llm-context-chatbot', 'https://llm-context-chatbot.vercel.app', 'https://github.com/Cynamide/llm-on-call', 'https://github.com/Cynamide/GAN/', 'https://github.com/Cynamide/minting-svelte', 'https://minting-svelte.netlify.app', 'https://www.linkedin.com/in/arjitagarwal123/', 'https://github.com/Cynamide/', 'https://www.instagram.com/cynamide_/', 'mailto:arjitagarwal123@gmail.com'].forEach(href => expect(hrefs).toContain(href));
  expect(screen.getByText(/PostgreSQL, Redis, MongoDB, SQLite/)).toBeInTheDocument();
});
test('switches between the recorded models', () => {
  render(<App />);
  [['Lunar Lander', 'Lunar-lander'], ['RL Games', 'RL_Games'], ['Customer Detection', 'customer_detection'], ['Image Segmentation', 'Image-Segmentation']].forEach(([title, repo]) => {
    fireEvent.click(screen.getByRole('button', { name: title }));
    expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: `${title} on GitHub` })).toHaveAttribute('href', `https://github.com/Cynamide/${repo}`);
  });
});
test('switches notes, updates the URL, and responds to browser history', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.history.replaceState({}, '', '/blog/ml-systems');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /Getting started with the roofline/i })).toBeVisible();
  expect(window.location.pathname).toBe('/blog/ml-systems/foundations/getting-started-with-the-roofline');
  const nav = screen.getByRole('navigation', { name: 'Notes by topic' });
  fireEvent.click(within(nav).getByRole('link', { name: 'The memory wall' }));
  await waitFor(() => expect(window.location.pathname).toBe('/blog/ml-systems/foundations/the-memory-wall'));
  expect(within(nav).getByRole('link', { name: 'The memory wall' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('Explore the roofline')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'H100 SXM' }));
  expect(screen.getByText('H100 ridge point')).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Arithmetic intensity/), { target: { value: '400' } });
  expect(screen.getByText('Limiting resource').parentElement).toHaveTextContent('Compute');
  window.history.replaceState({}, '', '/blog/ml-systems/foundations/prefill-and-decode');
  fireEvent.popState(window);
  expect(screen.getByRole('heading', { name: /Prefill and decode/i })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Decode' }));
  expect(screen.getByText('Decode step')).toBeVisible();
});
test('loads deep links and retains optimization interactions', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.history.replaceState({}, '', '/blog/ml-systems/optimization/when-the-gpu-waits-for-data');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /When the GPU waits for data/i })).toBeVisible();
  fireEvent.change(screen.getByLabelText(/CPU workers/), { target: { value: '16' } });
  expect(screen.getByText('43.7%')).toBeVisible();
  const nav = screen.getByRole('navigation', { name: 'Notes by topic' });
  fireEvent.click(within(nav).getByRole('link', { name: 'Quantization and performance' }));
  await waitFor(() => expect(window.location.pathname).toContain('/optimization/quantization-and-performance'));
  fireEvent.click(screen.getByRole('button', { name: 'INT4' }));
  expect(screen.getByText('Speedup vs FP16').parentElement).toHaveTextContent('3.4×');
});
test('retains interactive KV allocation', async () => {
  window.history.replaceState({}, '', '/blog/ml-systems/foundations/kv-cache-and-paged-attention');
  render(<App />);
  expect((await screen.findByText('Paged slots reserved')).parentElement).toHaveTextContent('1,008');
  fireEvent.click(screen.getByRole('button', { name: '256 tokens' }));
  expect(screen.getByText('Paged slots reserved').parentElement).toHaveTextContent('1,024');
  fireEvent.click(screen.getByRole('button', { name: 'Paged', exact: true }));
  expect(screen.getByText(/new request uses four separate free blocks/)).toBeVisible();
});
test('toggles the mobile topics drawer', async () => {
  window.history.replaceState({}, '', '/blog/ml-systems');
  render(<App />);
  const toggle = await screen.findByRole('button', { name: /browse topics/i });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

test('plays and pauses a recording with a click, without player controls', () => {
  const play = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  render(<App />);
  expect(document.querySelector('.recording video')).not.toHaveAttribute('controls');
  fireEvent.click(screen.getByRole('button', { name: 'Pause the Lunar Lander recording' }));
  expect(pause).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Play the Lunar Lander recording' }));
  expect(play).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Pause the Lunar Lander recording' })).toBeInTheDocument();
});
test('switches to dark mode and remembers it', () => {
  const store = new Map();
  vi.stubGlobal('localStorage', { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) });
  render(<App />);
  const toggle = screen.getByRole('button', { name: 'Dark mode' });
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(toggle);
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(localStorage.getItem('theme')).toBe('dark');
  fireEvent.click(toggle);
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('theme')).toBe('light');
  vi.unstubAllGlobals();
});
