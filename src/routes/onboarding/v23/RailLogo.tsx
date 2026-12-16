import freshworksRailLogo from '@/assets/v23/onboarding/freshworks-rail-logo.svg';

type RailLogoProps = {
  className?: string;
  dataFigmaNode?: string;
};

export function RailLogo({
  className = 'ws-intro-rail-logo',
  dataFigmaNode = 'I205:17294;701:9717',
}: RailLogoProps) {
  return (
    <div className={className} data-figma-node={dataFigmaNode}>
      <img src={freshworksRailLogo} alt="" width={32} height={32} />
    </div>
  );
}
