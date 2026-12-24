// Nieuw thema toevoegen? Eén regel hier + één bestand in deze map.
export const groepen = [
  { naam: 'Leerjaar 1–2', leeftijd: '6 tot 8 jaar', themas: [
    { id: 'honing', naam: 'De honingpot', zin: 'De pot loopt vol met honing', einde: 'De pot is vol' },
    { id: 'regenboog', naam: 'De regenboog', zin: 'Een regenwolk trekt een boog over het dal', einde: 'De regenboog is af' } ] },
  { naam: 'Leerjaar 3–4', leeftijd: '8 tot 10 jaar', themas: [
    { id: 'sluis', naam: 'De sluis', zin: 'Het water stijgt en tilt de boot omhoog', einde: 'De sluis gaat open' },
    { id: 'ballon', naam: 'De luchtballon', zin: 'De ballon stijgt tot bij de vuurtoren', einde: 'De ballon is boven' } ] },
  { naam: 'Leerjaar 5–6', leeftijd: '10 tot 12 jaar', themas: [
    { id: 'ruimte', naam: 'Het zonnestelsel', zin: 'Een raket reist van Mercurius naar Neptunus', einde: 'Neptunus bereikt' },
    { id: 'stad', naam: 'De stad', zin: 'De toren licht verdieping per verdieping op', einde: 'De toren is verlicht' } ] },
];
export const alle = groepen.flatMap(g => g.themas.map(t => ({ ...t, groep: g.naam })));
