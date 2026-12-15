// Shown inside the shell while a page's data loads (design: plain, no spinner animation, A11Y-03 reduced motion).
export default function Loading() {
  return <p className="muted" role="status">Loading…</p>;
}
