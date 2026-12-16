import { useEffect, useRef, useState } from 'react';
import type { DigitSlug } from '../../../components/digits/digitSvg';
import { ICON_BY_SLUG } from '../../../components/digits/digitIcons';
import { digitSlug } from '../../../lib/workers/digits';
import LineupFlat from './LineupFlat';
import type { LineupFlatProps } from './LineupFlat';
import { createLineupScene } from './scene';
import type { LineupScene } from './scene';

const QUERY = '(prefers-reduced-motion: reduce)';

function useReduceQuery(): boolean {
  const [reduce, setReduce] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = () => setReduce(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

/**
 * The 3D spotlight. Two canvases, both decoration (aria-hidden): a hero stage that shows the selected
 * character large, and a small row stage that draws all of them over the picker tiles. LineupFlat's
 * listbox owns hover, focus, click and keys, so nothing hit-tests the GL scenes. Every worker is
 * treated alike: if any has no Digit art, if any has newer flat icon art instead, or if WebGL is
 * unavailable, the whole spotlight is flat (the icon takes priority over extruding the Digit).
 */
export default function Lineup3D(props: LineupFlatProps) {
  const { workers, selectedId, onSelect, onConfirm } = props;
  const slugOf = (id: string): DigitSlug | null => digitSlug(id) ?? null;
  const slugs = workers.flatMap((w) => slugOf(w.id) ?? []);
  const allHaveArt = slugs.length === workers.length && slugs.length > 0 && slugs.every((s) => !ICON_BY_SLUG[s]);
  const slugKey = slugs.join(',');

  const reduce = useReduceQuery();
  const heroRef = useRef<HTMLCanvasElement>(null);
  const rowRef = useRef<HTMLCanvasElement>(null);
  const scenesRef = useRef<{ hero: LineupScene; row: LineupScene } | null>(null);
  const selectedSlug = useRef<DigitSlug | null>(null);
  selectedSlug.current = slugOf(selectedId);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const list = slugKey.split(',') as DigitSlug[];
    const heroCanvas = heroRef.current;
    const rowCanvas = rowRef.current;
    const hero = heroCanvas && allHaveArt ? createLineupScene(heroCanvas, { reduce, slugs: list, layout: 'hero' }) : null;
    const row = rowCanvas && allHaveArt ? createLineupScene(rowCanvas, { reduce, slugs: list, layout: 'row' }) : null;
    if (!hero || !row) {
      hero?.dispose();
      row?.dispose();
      setFailed(true);
      return;
    }
    scenesRef.current = { hero, row };
    hero.select(selectedSlug.current);
    row.select(selectedSlug.current);
    return () => {
      hero.dispose();
      row.dispose();
      scenesRef.current = null;
    };
  }, [reduce, slugKey, allHaveArt]);

  useEffect(() => {
    scenesRef.current?.hero.select(slugOf(selectedId));
    scenesRef.current?.row.select(slugOf(selectedId));
    // slugOf is a pure lookup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  if (failed) return <LineupFlat workers={workers} selectedId={selectedId} onSelect={onSelect} onConfirm={onConfirm} />;

  return (
    <LineupFlat
      workers={workers}
      selectedId={selectedId}
      onSelect={onSelect}
      onConfirm={onConfirm}
      onHot={(id) => scenesRef.current?.row.hot(id === null ? null : slugOf(id))}
      heroCanvas={<canvas ref={heroRef} aria-hidden="true" className="onb-spot-canvas" />}
      rowCanvas={<canvas ref={rowRef} aria-hidden="true" className="onb-spot-rowcanvas" />}
    />
  );
}
