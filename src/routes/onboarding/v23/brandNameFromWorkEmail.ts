/** e.g. ashok@sandmade.com → Sandmade (domain label before the public suffix). */
export function brandNameFromWorkEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0 || atIndex >= trimmed.length - 1) return '';

  const domain = trimmed.slice(atIndex + 1).toLowerCase();
  const labels = domain.split('.').filter(Boolean);
  if (labels.length === 0) return '';

  const raw =
    labels.length >= 2 ? labels[labels.length - 2]! : labels[0]!;
  if (!raw) return '';

  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
