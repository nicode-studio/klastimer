// Eén wereld per leerjaar. Nieuwe wereld? Voeg hier een regel toe en maak een bestand in deze map.
export const werelden = [
  { id: 'weide', naam: 'Honingweide', graad: '1e leerjaar', zin: 'De bijtjes vullen de pot', einde: 'De pot is vol!', laad: () => import('./weide.js') },
  { id: 'zonnebloem', naam: 'Zonnebloem', graad: '2e leerjaar', zin: 'Van zaadje tot reus van 2 meter', einde: 'De zonnebloem bloeit!', laad: () => import('./zonnebloem.js') },
  { id: 'ballon', naam: 'Ballonvaart', graad: '3e leerjaar', zin: 'Stijg op naar de berghut', einde: 'De top is bereikt!', laad: () => import('./ballon.js') },
  { id: 'duikboot', naam: 'Diepzee', graad: '4e leerjaar', zin: 'Duik naar de schat op de bodem', einde: 'De schat is gevonden!', laad: () => import('./duikboot.js') },
  { id: 'boomhut', naam: 'Boomhut', graad: '5e leerjaar', zin: 'Een jaar in vier seizoenen', einde: 'Het jaar is rond!', laad: () => import('./boomhut.js') },
  { id: 'ruimte', naam: 'Ruimtereis', graad: '6e leerjaar', zin: 'Van Neptunus naar huis', einde: 'Geland op aarde!', laad: () => import('./ruimte.js') },
];
