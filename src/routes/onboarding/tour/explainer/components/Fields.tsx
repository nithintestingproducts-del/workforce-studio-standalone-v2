/*
  The scene background: blush, lilac and sky with large blurred blobs, so the
  gradient has depth. `drift` (0 to 1) slides the blobs a little over a scene,
  which keeps the field alive without drawing the eye.

  The opening and closing cards use the quieter field in Kinetic.tsx.
*/
export function LightField({ drift = 0 }: { drift?: number }) {
  const d = drift * 40;
  return (
    <div className="field-light" aria-hidden="true">
      <span className="blob" style={{ width: 620, height: 620, left: -160, top: -220, background: '#ffd0da', transform: `translate(${d}px, ${d * 0.4}px)` }} />
      <span className="blob" style={{ width: 560, height: 560, right: -140, top: -120, background: '#cfe3ff', transform: `translate(${-d * 0.6}px, ${d * 0.5}px)` }} />
      <span className="blob" style={{ width: 700, height: 520, left: 320, bottom: -300, background: '#e2d4ff', transform: `translate(${d * 0.3}px, ${-d * 0.5}px)` }} />
    </div>
  );
}
