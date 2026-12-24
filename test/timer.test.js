import { describe, expect, it } from 'vitest';
import { FocusTimer } from '../src/kern/timer.js';

const maak = (minuten = 10) => { let nu = 0; const t = new FocusTimer(minuten, () => nu); return { t, verder: ms => { nu += ms; } }; };

describe('FocusTimer', () => {
  it('telt gelijkmatig af', () => {
    const { t, verder } = maak(); t.start(); verder(150000);
    expect(t.progress).toBe(.25); expect(t.remaining).toBe(450000);
  });
  it('staat stil tijdens een pauze', () => {
    const { t, verder } = maak(); t.start(); verder(60000); t.pause(); verder(999999); expect(t.elapsed).toBe(60000);
    t.resume(); verder(1000); expect(t.elapsed).toBe(61000);
  });
  it('meldt het einde precies één keer', () => {
    const { t, verder } = maak(1), gemeld = []; t.on(e => gemeld.push(e)); t.start(); verder(70000); t.tick(); t.tick();
    expect(gemeld).toEqual(['start', 'done']); expect(t.remaining).toBe(0);
  });
  it('houdt de duur tussen 1 en 60 minuten en wijzigt niet tijdens het lopen', () => {
    const { t } = maak(); t.setMinutes(0); expect(t.minutes).toBe(1); t.setMinutes(99); expect(t.minutes).toBe(60);
    t.start(); t.setMinutes(5); expect(t.minutes).toBe(60);
  });
  it('gaat na herladen verder op het juiste punt', () => {
    let nu = 0; const a = new FocusTimer(10, () => nu); a.start(); nu = 120000;
    const b = new FocusTimer(10, () => nu); b.load(JSON.parse(JSON.stringify(a.save()))); nu = 180000;
    expect(b.elapsed).toBe(180000); expect(b.state).toBe('running');
  });
});
