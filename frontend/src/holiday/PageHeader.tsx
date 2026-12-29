import { ReactNode } from 'react';
import Fireworks, { useFireworks, FireworksButton } from './Fireworks';
import { useHoliday } from './season';

function Airfield() {
  const { paused, toggle } = useFireworks();
  return (
    <div className="ny-airfield">
      <Fireworks paused={paused} />
      <FireworksButton paused={paused} toggle={toggle} />
    </div>
  );
}

/** Keep regular headers unchanged outside the New Year window. */
export default function PageHeader({ children, className = 'page-header' }: { children: ReactNode; className?: string }) {
  const { newYear } = useHoliday();
  if (!newYear) return <div className={className}>{children}</div>;
  return (
    <div className={'ny-banner ' + className}>
      <div className="ny-heading">{children}</div>
      <Airfield />
      <div className="ny-divider" aria-hidden="true"><span>✦</span>{newYear}<span>✦</span></div>
    </div>
  );
}
