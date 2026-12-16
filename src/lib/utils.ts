/** Join class names. No clsx/tailwind-merge — those packages are not in this app. */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}
