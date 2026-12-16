const skillIcons = import.meta.glob('../../../../assets/discover/skill-icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const appIcons = import.meta.glob('../../../../assets/discover/mc-apps/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const find = (set: Record<string, string>, name: string) => Object.entries(set).find(([path]) => path.endsWith(`/${name}.svg`))?.[1] ?? '';

/** A skill's icon, by the name the Jobs data gives it (fig-summary, fig-reply...). */
export const skillIconUrl = (name: string) => find(skillIcons, name);
/** An app's mark, or one of the page's own pieces (search, approval-required...). */
export const appIconUrl = (name: string) => find(appIcons, name);
