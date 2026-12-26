export type DemoMusicCategory = "Wedding" | "Khitan" | "Aqiqah" | "Birthday";

export interface CatalogDemoThemeSpec {
  id: string;
  name: string;
  category: DemoMusicCategory;
  demoUrl: string;
  defaultMusic: string;
}

const DEFAULT_WEDDING_MAIN =
  "https://drive.google.com/file/d/1J1jrhW12n1f0dhqWpYaJD9rLu6fqOa8s/view?usp=drive_link";
const DEFAULT_WEDDING_ALT =
  "https://drive.google.com/file/d/1r7lOmps_NI1clBhXjKKyN4pliWRg9mLy/view?usp=drive_link";
const DEFAULT_WEDDING_JAVA =
  "https://drive.google.com/file/d/17m_VVU8mZ63uw_CIYgrL0ZgwP2WNVa2a/view?usp=drive_link";
const DEFAULT_WEDDING_9 =
  "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link";
const DEFAULT_KHITAN_MUSIC =
  "https://drive.google.com/file/d/1tB0uV5Z3f55bQ1v1a9e7Q9P5v-kQ-8tL/view?usp=drive_link";
const DEFAULT_BIRTHDAY_MUSIC =
  "https://drive.google.com/file/d/1dtuutyBPZnthZq-T5vDvARRjBiEjVGuQ/view?usp=drive_link";

export const CATALOG_DEMO_THEMES: CatalogDemoThemeSpec[] = [
  { id: "wedding-12", name: "Wedding 12", category: "Wedding", demoUrl: "/wedding-12", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-11", name: "Wedding 11", category: "Wedding", demoUrl: "/wedding-11", defaultMusic: DEFAULT_WEDDING_9 },
  { id: "wedding-10", name: "Wedding 10", category: "Wedding", demoUrl: "/wedding-10", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-9", name: "Wedding 9", category: "Wedding", demoUrl: "/wedding-9", defaultMusic: DEFAULT_WEDDING_9 },
  { id: "wedding-1", name: "Wedding 1", category: "Wedding", demoUrl: "/wedding-1", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-2", name: "Wedding 2", category: "Wedding", demoUrl: "/wedding-2", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-3", name: "Wedding 3", category: "Wedding", demoUrl: "/wedding-3", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-4", name: "Wedding 4", category: "Wedding", demoUrl: "/wedding-4", defaultMusic: DEFAULT_WEDDING_ALT },
  { id: "wedding-5", name: "Wedding 5", category: "Wedding", demoUrl: "/wedding-5", defaultMusic: DEFAULT_WEDDING_JAVA },
  { id: "wedding-6", name: "Wedding 6", category: "Wedding", demoUrl: "/wedding-6", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-7", name: "Wedding 7", category: "Wedding", demoUrl: "/wedding-7", defaultMusic: DEFAULT_WEDDING_MAIN },
  { id: "wedding-8", name: "Wedding 8", category: "Wedding", demoUrl: "/wedding-8", defaultMusic: DEFAULT_WEDDING_ALT },

  { id: "khitan-1", name: "Khitan 1", category: "Khitan", demoUrl: "/khitan-1", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-2", name: "Khitan 2", category: "Khitan", demoUrl: "/khitan-2", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-3", name: "Khitan 3", category: "Khitan", demoUrl: "/khitan-3", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-4", name: "Khitan 4", category: "Khitan", demoUrl: "/khitan-4", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-5", name: "Khitan 5", category: "Khitan", demoUrl: "/khitan-5", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-6", name: "Khitan 6", category: "Khitan", demoUrl: "/khitan-6", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-7", name: "Khitan 7", category: "Khitan", demoUrl: "/khitan-7", defaultMusic: DEFAULT_KHITAN_MUSIC },
  { id: "khitan-8", name: "Khitan 8", category: "Khitan", demoUrl: "/khitan-8", defaultMusic: DEFAULT_KHITAN_MUSIC },

  { id: "aqiqah-1", name: "Aqiqah 1", category: "Aqiqah", demoUrl: "/aqiqah-1", defaultMusic: DEFAULT_KHITAN_MUSIC },

  { id: "birthday-1", name: "Birthday 1", category: "Birthday", demoUrl: "/birthday-1", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-2", name: "Birthday 2", category: "Birthday", demoUrl: "/birthday-2", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-3", name: "Birthday 3", category: "Birthday", demoUrl: "/birthday-3", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-4", name: "Birthday 4", category: "Birthday", demoUrl: "/birthday-4", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-5", name: "Birthday 5", category: "Birthday", demoUrl: "/birthday-5", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-6", name: "Birthday 6", category: "Birthday", demoUrl: "/birthday-6", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-7", name: "Birthday 7", category: "Birthday", demoUrl: "/birthday-7", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
  { id: "birthday-8", name: "Birthday 8", category: "Birthday", demoUrl: "/birthday-8", defaultMusic: DEFAULT_BIRTHDAY_MUSIC },
];

export const CATALOG_DEMO_THEME_MAP = new Map<string, CatalogDemoThemeSpec>(
  CATALOG_DEMO_THEMES.map((t) => [t.id, t])
);
