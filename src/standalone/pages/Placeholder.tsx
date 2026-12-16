import { PageHeader } from '../../components/ui';

/** The six pages beyond Home are designed one at a time. Until then each says what it is for, in the Studio page header. */
export default function Placeholder({ title, lede }: { title: string; lede: string }) {
  return (
    <>
      <PageHeader title={title} lede={lede} />
      <p className="sa-soon">This page is designed next.</p>
    </>
  );
}
