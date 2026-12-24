# Klastimer

Een focustimer voor de klas. Elke graad krijgt een eigen, schermvullende wereld waarin je de tijd ziet voorbijgaan.

Alle werelden delen dezelfde geïllustreerde stijl. Tijdens een lopende timer kun je van wereld wisselen.

| Graad | Wereld | Zo zie je de tijd |
| --- | --- | --- |
| 1e graad (6 tot 8 jaar) | Honingweide | De bijtjes vullen de honingpot, die aan het einde een deksel krijgt |
| 2e graad (8 tot 10 jaar) | Ballonvaart | De ballon stijgt terwijl de dag voorbijgaat, en landt bij de berghut |
| 3e graad (10 tot 12 jaar) | Ruimtereis | De raket vliegt van Neptunus langs de planeten naar huis en landt op aarde |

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

Een wereld geeft een `scene`, een `camera` en een functie `zet(voortgang, tijd, klaar, dt)` terug. `klaar` wordt waar zodra de tijd om is; dan speelt de wereld haar eindanimatie. Met `etiket()` kan een wereld een naam en weetje tonen, zoals bij de planeten. Een nieuwe wereld is dus één bestand, één regel in `index.js` en één kaartbeeld in `public/beeld/`.

De achtergrondmuziek staat standaard uit. Ze wordt live opgewekt in `src/kern/geluid.js`; daar staan ook de akkoorden per wereld.

Sneltoetsen: spatie (start en pauze), W (wereld), G (muziek), S (seconden), F (volledig scherm).
