// Lichtbreking aan de rand van glazen panelen. Werkt in Chrome en Edge; elders blijft het gewone matglas.
const NS = 'http://www.w3.org/2000/svg';
const kan = !!window.chrome && CSS.supports('backdrop-filter', 'url(#a)');
let teller = 0;

function kaart(w, h, straal, rand) { // rood = verschuiving x, groen = verschuiving y
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - w / 2 + straal, qy = Math.abs(py) - h / 2 + straal;
    const mx = Math.max(qx, 0), my = Math.max(qy, 0), l = Math.hypot(mx, my), diep = -(l + Math.min(Math.max(qx, qy), 0) - straal);
    let nx = 0, ny = 0;
    if (l > 0) { nx = mx / l; ny = my / l; } else if (qx > qy) nx = 1; else ny = 1;
    const t = Math.max(0, 1 - diep / rand), k = t * t * t, i = (y * w + x) * 4;
    im.data[i] = 128 - Math.sign(px) * nx * k * 127; im.data[i + 1] = 128 - Math.sign(py) * ny * k * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c.toDataURL();
}

export function slijp(el) {
  if (!kan) return;
  const id = 'lens' + teller++, f = document.createElementNS(NS, 'filter');
  for (const [k, v] of Object.entries({ id, x: 0, y: 0, width: '100%', height: '100%', filterUnits: 'objectBoundingBox', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
  document.getElementById('lenzen').append(f);
  let vorig = '', wacht;
  const maak = () => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || vorig === w + 'x' + h) return;
    vorig = w + 'x' + h;
    const url = kaart(w, h, Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), 20);
    f.innerHTML = `<feImage href="${url}" x="0" y="0" width="${w}" height="${h}" result="k" preserveAspectRatio="none"/><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="v"/><feDisplacementMap in="v" in2="k" scale="64" xChannelSelector="R" yChannelSelector="G"/>`;
    el.style.backdropFilter = `url(#${id}) saturate(1.6)`;
  };
  new ResizeObserver(() => { clearTimeout(wacht); wacht = setTimeout(maak, 60); }).observe(el);
}
