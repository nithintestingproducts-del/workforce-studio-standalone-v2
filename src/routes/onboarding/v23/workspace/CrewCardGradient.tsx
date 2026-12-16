import type { CSSProperties } from 'react';

type GradientBlob = {
  id: string;
  color: string;
  blurPx: number;
  widthPct: number;
  heightPct: number;
  leftPct: number;
  topPct: number;
  opacity: number;
  motion: 'a' | 'b' | 'c';
  delayS: number;
  durationS: number;
  rotateDeg?: number;
};

const SYS_ADMIN_BLOBS: GradientBlob[] = [
  { id: 'sa1', color: '#c690e6', blurPx: 32, widthPct: 48, heightPct: 16, leftPct: -5, topPct: 58, opacity: 0.45, motion: 'a', delayS: 0, durationS: 14, rotateDeg: -15 },
  { id: 'sa2', color: '#d7b8f2', blurPx: 32, widthPct: 62, heightPct: 11, leftPct: -12, topPct: 72, opacity: 0.5, motion: 'b', delayS: -2.5, durationS: 17, rotateDeg: -15 },
  { id: 'sa3', color: '#ee9fbc', blurPx: 30, widthPct: 50, heightPct: 14, leftPct: 22, topPct: 65, opacity: 0.45, motion: 'c', delayS: -4, durationS: 15 },
  { id: 'sa4', color: '#fbd9d4', blurPx: 28, widthPct: 52, heightPct: 12, leftPct: 52, topPct: 68, opacity: 0.5, motion: 'a', delayS: -1, durationS: 16, rotateDeg: 17 },
  { id: 'sa5', color: '#b98be4', blurPx: 30, widthPct: 40, heightPct: 10, leftPct: 38, topPct: 78, opacity: 0.38, motion: 'b', delayS: -6, durationS: 18 },
];

const KM_BLOBS: GradientBlob[] = [
  { id: 'km1', color: '#addda6', blurPx: 32, widthPct: 48, heightPct: 16, leftPct: -8, topPct: 60, opacity: 0.45, motion: 'b', delayS: 0, durationS: 15, rotateDeg: -15 },
  { id: 'km2', color: '#a0f9f0', blurPx: 32, widthPct: 55, heightPct: 12, leftPct: 12, topPct: 70, opacity: 0.4, motion: 'a', delayS: -3, durationS: 14 },
  { id: 'km3', color: '#accff8', blurPx: 30, widthPct: 50, heightPct: 12, leftPct: 42, topPct: 64, opacity: 0.5, motion: 'c', delayS: -5, durationS: 16 },
  { id: 'km4', color: '#dbcaf8', blurPx: 28, widthPct: 52, heightPct: 11, leftPct: 58, topPct: 74, opacity: 0.5, motion: 'b', delayS: -1.5, durationS: 17, rotateDeg: 2 },
  { id: 'km5', color: '#7ec8e8', blurPx: 30, widthPct: 38, heightPct: 10, leftPct: 28, topPct: 78, opacity: 0.35, motion: 'c', delayS: -7, durationS: 19 },
];

const INSIGHTS_BLOBS: GradientBlob[] = [
  { id: 'ic1', color: '#f4f45d', blurPx: 32, widthPct: 48, heightPct: 16, leftPct: -4, topPct: 62, opacity: 0.45, motion: 'a', delayS: 0, durationS: 14 },
  { id: 'ic2', color: '#f9d28a', blurPx: 32, widthPct: 62, heightPct: 11, leftPct: -14, topPct: 74, opacity: 0.5, motion: 'b', delayS: -2, durationS: 16 },
  { id: 'ic3', color: '#eea044', blurPx: 30, widthPct: 54, heightPct: 13, leftPct: 18, topPct: 66, opacity: 0.4, motion: 'c', delayS: -4.5, durationS: 15 },
  { id: 'ic4', color: '#f68b6b', blurPx: 30, widthPct: 34, heightPct: 10, leftPct: 52, topPct: 70, opacity: 0.35, motion: 'a', delayS: -1, durationS: 17 },
  { id: 'ic5', color: '#ffd4a8', blurPx: 28, widthPct: 42, heightPct: 10, leftPct: 36, topPct: 80, opacity: 0.4, motion: 'c', delayS: -6, durationS: 18 },
];

const VARIANT_MAP = {
  'sys-admin': SYS_ADMIN_BLOBS,
  'knowledge-manager': KM_BLOBS,
  insights: INSIGHTS_BLOBS,
} as const;

type CrewCardGradientProps = {
  variant: keyof typeof VARIANT_MAP;
};

export function CrewCardGradient({ variant }: CrewCardGradientProps) {
  const blobs = VARIANT_MAP[variant];
  return (
    <div className="ws-crew-card__gradient" aria-hidden>
      {blobs.map((blob) => (
        <span
          key={blob.id}
          className={`ws-crew-card__gradient-blob ws-crew-card__gradient-blob--${blob.motion}`}
          style={
            {
              '--blob-color': blob.color,
              '--blob-blur': `${blob.blurPx}px`,
              '--blob-w': `${blob.widthPct}%`,
              '--blob-h': `${blob.heightPct}%`,
              '--blob-left': `${blob.leftPct}%`,
              '--blob-top': `${blob.topPct}%`,
              '--blob-opacity': blob.opacity,
              '--blob-delay': `${blob.delayS}s`,
              '--blob-duration': `${blob.durationS}s`,
              '--blob-rotate': blob.rotateDeg ? `${blob.rotateDeg}deg` : '0deg',
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
