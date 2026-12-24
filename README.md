# Klastimer

Een focustimer voor de klas. Elke graad krijgt een eigen, schermvullende wereld waarin je de tijd ziet voorbijgaan.

| Graad | Wereld | Zo zie je de tijd |
| --- | --- | --- |
| 1e graad (6 tot 8 jaar) | Honingweide, prentenboekstijl | De bijtjes vullen de honingpot |
| 2e graad (8 tot 10 jaar) | Ballonvaart, reisaffichestijl | De ballon stijgt naar de top en de dag gaat voorbij |
| 3e graad (10 tot 12 jaar) | Ruimtereis, filmische stijl | De raket passeert de planeten tot bij Neptunus |

## Starten

```
npm install
npm run dev      # lokaal bekijken
npm test         # timerlogica testen
npm run build    # website klaarzetten in dist/
```

## Opbouw

- `src/main.js`: bediening, voorkeuren en beeldlus
- `src/kern/`: timer, geluid, beeldmotor, glaseffect en bouwstenen voor landschappen
- `src/werelden/`: één bestand per wereld, met `index.js` als lijst

Een wereld geeft een `scene`, een `camera` en een functie `zet(voortgang, tijd, klaar, dt)` terug. Een nieuwe wereld is dus één bestand, één regel in `index.js` en één kaartbeeld in `public/beeld/`.

De achtergrondmuziek staat standaard uit. Ze wordt live opgewekt in `src/kern/geluid.js`; daar staan ook de akkoorden per wereld.

Sneltoetsen: spatie (start en pauze), W (wereld), G (muziek), S (seconden), F (volledig scherm).
