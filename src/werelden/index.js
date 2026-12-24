// Eén wereld per graad. Nieuwe wereld? Voeg hier een regel toe en maak een bestand in deze map.
export const werelden = [
  { id: 'weide', naam: 'Honingweide', graad: '1e graad', leeftijd: '6 tot 8 jaar', zin: 'De bijtjes vullen de pot', einde: 'De pot is vol!', laad: () => import('./weide.js') },
  { id: 'ballon', naam: 'Ballonvaart', graad: '2e graad', leeftijd: '8 tot 10 jaar', zin: 'Stijg op naar de top', einde: 'De top is bereikt!', laad: () => import('./ballon.js') },
  { id: 'ruimte', naam: 'Ruimtereis', graad: '3e graad', leeftijd: '10 tot 12 jaar', zin: 'Van de aarde naar Neptunus', einde: 'Neptunus bereikt', laad: () => import('./ruimte.js') },
];
