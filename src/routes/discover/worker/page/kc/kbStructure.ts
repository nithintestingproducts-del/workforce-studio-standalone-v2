/*
  Bootstrapping: a customer with a low or no knowledge base. Knowledge Curator reads past tickets and proposes a whole structure:
  categories, and the articles inside each, with how many requests each one would answer. Example data (Acme).
*/

export type BootArticle = { id: string; title: string; /** Requests a month this article would answer on its own. */ deflections: number; /** Past tickets the draft was written from: the proof behind it. */ tickets: number };
export type BootCategory = { id: string; name: string; articles: BootArticle[] };

const a = (id: string, title: string, deflections: number): BootArticle => ({ id, title, deflections, tickets: deflections });

export const BOOT_CATEGORIES: BootCategory[] = [
  { id: 'accounts', name: 'Accounts & access', articles: [
    a('acc-1', 'Reset your password', 820), a('acc-2', 'Set up multi-factor authentication', 710), a('acc-3', 'Unlock a locked account', 540),
    a('acc-4', 'Request access to a shared drive', 330), a('acc-5', 'Get your account as a new joiner', 220), a('acc-6', 'Recover access after changing your phone', 180),
  ] },
  { id: 'devices', name: 'Devices & hardware', articles: [
    a('dev-1', 'What to do when your laptop will not turn on', 460), a('dev-2', 'Request a replacement laptop', 310), a('dev-3', 'Set up a second monitor', 240),
    a('dev-4', 'Fix a broken keyboard or mouse', 170), a('dev-5', 'Return your devices when you leave', 90),
  ] },
  { id: 'software', name: 'Software & licences', articles: [
    a('sw-1', 'Request software from the approved list', 640), a('sw-2', 'Install Figma', 380), a('sw-3', 'Get a Zoom licence', 300), a('sw-4', 'Renew an expiring licence', 210),
    a('sw-5', 'Install Microsoft 365 apps', 190), a('sw-6', 'Request admin rights for an app', 120), a('sw-7', 'Remove software you no longer use', 60),
  ] },
  { id: 'network', name: 'Network & VPN', articles: [
    a('net-1', 'Connect to the company VPN', 780), a('net-2', 'Fix a VPN that keeps disconnecting', 410), a('net-3', 'Fix slow Wi-Fi in the office', 280),
    a('net-4', 'Connect to guest Wi-Fi', 150), a('net-5', 'Set up the VPN on a new device', 130),
  ] },
];

/** What the customer has today, and what they keep: Freshservice's own default categories stay as they are. */
export const BOOT_DEFAULTS = { kept: 3, articlesToday: 8, categoriesToday: 3 };

export const bootTotals = () => {
  const articles = BOOT_CATEGORIES.reduce((sum, category) => sum + category.articles.length, 0);
  const tickets = BOOT_CATEGORIES.reduce((sum, category) => sum + category.articles.reduce((inner, article) => inner + article.tickets, 0), 0);
  return { articles, tickets, categories: BOOT_CATEGORIES.length, after: BOOT_DEFAULTS.articlesToday + articles, categoriesAfter: BOOT_DEFAULTS.categoriesToday + BOOT_CATEGORIES.length };
};

/** The checks run on the drafts before anything can be published. All of them are simulated to pass in the example. */
export const BOOT_CHECKS = (articles: number) => [
  { id: 'dupes', label: 'No duplicates', detail: `${articles} drafts compared with the ${BOOT_DEFAULTS.articlesToday} articles you already have.` },
  { id: 'pii', label: 'No personal data', detail: 'Names, emails and ticket numbers were taken out of every draft.' },
  { id: 'src', label: 'Every draft cites its tickets', detail: 'Each article links to the past tickets it was written from.' },
  { id: 'cats', label: 'Categories fit Freshservice', detail: 'The new categories sit alongside your 3 default categories.' },
];

/** The draft itself, as a reader would see it when they open it. Example wording, built from the article's title. */
export const bootBody = (article: BootArticle) => {
  const task = article.title.charAt(0).toLowerCase() + article.title.slice(1);
  return {
    intro: `This article explains how to ${task}. It is written for employees and covers the usual case.`,
    steps: [
      'Open the self-service portal and sign in with your work account.',
      `Search for "${article.title}" or pick it from the category list.`,
      'Follow the on-screen steps and confirm when you are asked to.',
      'Wait for the confirmation message. It usually arrives within a few minutes.',
    ],
    help: 'If a step does not work, raise a request from the portal and a person will pick it up.',
  };
};
