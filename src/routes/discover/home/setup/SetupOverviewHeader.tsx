/** Top of the page: the "Example data" label chip, and nothing else. */
export function SetupOverviewHeader({ exampleLabel }: { exampleLabel: string }) {
  return (
    <header className="ps-top">
      <p className="ps-pill ps-top__label">{exampleLabel}</p>
    </header>
  );
}
