import { Banner, TextButton } from '@freshworks/dew-components'

/** Shown above the sample page: everything below it is example data. It is Dew's own Banner, warning variant, and sticks to the top while the page scrolls. */
export function SampleBanner({ title, children, onBack }: { title: string; children: React.ReactNode; onBack?: () => void }) {
  return (
    <div className="po-sample-wrap" role="status">
      <Banner message={{
        variant: 'warning',
        content: (
          <>
            <strong>{title}</strong> {children}
            {onBack ? <> <TextButton variant="link" type="button" onClick={onBack}>Back</TextButton></> : null}
          </>
        ),
      }} />
    </div>
  )
}
