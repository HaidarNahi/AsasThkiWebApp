/** Facts that change over time live here, so they are easy to check. */
export const facts = {
  play: { live: true, url: 'https://play.google.com/store/apps/details?id=com.wobblebee.nutsbolts' },
  narjes: { productionSince: new Date(2026, 5, 1), storefrontSince: new Date(2026, 7, 1), store: 'https://narjes.store/' },
  game: { levels: 1000, cars: 74, achievements: 47, languages: 13, checked: '2026-11-30' },
} as const;
