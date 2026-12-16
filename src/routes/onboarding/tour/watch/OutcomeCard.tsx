import type { Story } from './stories';

export default function OutcomeCard({ story }: { story: Story }) {
  return (
    <div className="endc">
      <b>{story.tag}</b>
      <span>{story.summary.map((item) => `${item[0]} ${item[1]}`).join(' · ')}</span>
    </div>
  );
}
