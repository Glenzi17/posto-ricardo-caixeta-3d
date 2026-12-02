import * as THREE from 'three';
import { PARTNER_COLORS } from './materials.js';

const ASSETS = '/assets/brand/';
const MERCADO_LIVRE_LOGO = '/assets/partners/mercado-livre-logo.png';
const MERCADO_LIVRE_YELLOW = `#${PARTNER_COLORS.mercadoLivre.toString(16).padStart(6, '0')}`;
const NAME_FONT = '"RCName"';
const POSTO_FONT = '"RCPosto"';
const WHITE = '#ffffff';
const CYAN = '#22b8f0';
const ROYAL = '#1a37c2';
const CAP = 0.36;

export const LOGOS = {
  current: { file: 'logo-white.svg', label: 'Nova' },
  previous: { file: 'logo-previous.svg', label: 'Anterior' },
};
export const DEFAULT_LOGO = 'current';

const loadImage = async (src) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

export async function loadBrandAssets() {
  const faces = [
    new FontFace('RCName', `url(${ASSETS}fonts/ArchivoRC-Nome-ExtraBoldItalic-w118.ttf)`),
    new FontFace('RCPosto', `url(${ASSETS}fonts/ArchivoRC-Posto-SemiBoldItalic-w125.ttf)`),
  ];
  const names = Object.keys(LOGOS);
  const [fonts, images, logoImages] = await Promise.all([
    Promise.all(faces.map((face) => face.load())),
    Promise.all([...['stripes-white.svg', 'stripes-blue.svg'].map((file) => ASSETS + file), MERCADO_LIVRE_LOGO].map(loadImage)),
    Promise.all(names.map((name) => loadImage(ASSETS + LOGOS[name].file))),
  ]);
  fonts.forEach((face) => document.fonts.add(face));
  const [stripesWhite, stripesBlue, mercadoLivre] = images;
  const logos = Object.fromEntries(names.map((name, i) => [name, logoImages[i]]));
  return { logos, stripesWhite, stripesBlue, mercadoLivre };
}

const fitFont = (ctx, family, text, maxWidth, maxSize) => {
  ctx.font = `${maxSize}px ${family}`;
  const size = Math.min(maxSize, (maxSize * maxWidth) / ctx.measureText(text).width);
  ctx.font = `${size}px ${family}`;
  return size;
};

const writeCentered = (ctx, family, text, { x, y, maxWidth, maxSize, align = 'center' }) => {
  const size = fitFont(ctx, family, text, maxWidth, maxSize);
  ctx.textAlign = align;
  ctx.fillText(text, x, y + size * CAP);
  return size;
};

const aspectOf = (image) => image.naturalWidth / image.naturalHeight;

export function createDecals(assets, keep) {
  const cache = new Map();
  const glowing = [];
  const redraws = [];
  const state = { logo: assets.logos[DEFAULT_LOGO] };
  const material = (key, width, height, draw, { opaque = false, glow = true, dynamic = false } = {}) => {
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const paint = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = WHITE;
      draw(ctx, width, height);
    };
    paint();
    const texture = keep(new THREE.CanvasTexture(canvas));
    if (dynamic)
      redraws.push(() => {
        paint();
        texture.needsUpdate = true;
      });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const decal = keep(
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.45,
        alphaTest: opaque ? 0 : 0.5,
        alphaToCoverage: !opaque,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        ...(glow ? { emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0 } : {}),
      }),
    );
    if (glow) glowing.push(decal);
    cache.set(key, decal);
    return decal;
  };

  const logoAspect = Math.max(...Object.values(assets.logos).map(aspectOf));
  const stripesAspect = aspectOf(assets.stripesWhite);

  const drawLogo = (ctx, x, y, width, height) => {
    const aspect = aspectOf(state.logo);
    const [w, h] = aspect >= width / height ? [width, width / aspect] : [height * aspect, height];
    ctx.drawImage(state.logo, x + (width - w) / 2, y + (height - h) / 2, w, h);
  };

  const logo = () =>
    material('logo', 4096, Math.round(4096 / logoAspect), (ctx, w, h) => drawLogo(ctx, 0, 0, w, h), { dynamic: true });

  const sign = (text, aspect) =>
    material(`sign:${text}`, 1024, Math.round(1024 / aspect), (ctx, w, h) => {
      writeCentered(ctx, NAME_FONT, text, { x: w / 2, y: h * 0.36, maxWidth: w * 0.8, maxSize: h * 0.44 });
      ctx.fillRect(0, h * 0.66, w, h * 0.12);
    });

  const oilChange = (aspect) =>
    material('oil-change', 2048, Math.round(2048 / aspect), (ctx, w, h) => {
      const text = 'TROCA DE ÓLEO';
      const iconHeight = h * 0.44;
      const iconWidth = iconHeight * stripesAspect;
      const size = fitFont(ctx, NAME_FONT, text, w * 0.62, h * 0.4);
      const textWidth = ctx.measureText(text).width;
      const gap = h * 0.14;
      const left = (w - (textWidth + gap + iconWidth)) / 2;
      ctx.textAlign = 'left';
      ctx.fillText(text, left, h * 0.34 + size * CAP);
      ctx.drawImage(assets.stripesWhite, left + textWidth + gap, h * 0.34 - iconHeight / 2, iconWidth, iconHeight);
      ctx.fillRect(0, h * 0.66, w, h * 0.12);
    });

  const fuelBox = ({ letter, lines }, aspect) =>
    material(`fuel:${lines.join('/')}`, 1024, Math.round(1024 / aspect), (ctx, w, h) => {
      ctx.fillStyle = CYAN;
      ctx.fillRect(0, 0, h, h);
      ctx.fillStyle = WHITE;
      writeCentered(ctx, NAME_FONT, letter, { x: h / 2, y: h / 2, maxWidth: h * 0.7, maxSize: h * 0.7 });
      const textLeft = h + w * 0.05;
      const textWidth = w - textLeft - w * 0.04;
      const rows = lines.length === 1 ? [{ y: 0.44, size: 0.46 }] : [{ y: 0.3, size: 0.32 }, { y: 0.68, size: 0.27 }];
      lines.forEach((line, i) =>
        writeCentered(ctx, NAME_FONT, line, { x: textLeft, y: h * rows[i].y, maxWidth: textWidth, maxSize: h * rows[i].size, align: 'left' }),
      );
      writeCentered(ctx, POSTO_FONT, 'COMUM', { x: w * 0.96, y: h * 0.86, maxWidth: w * 0.2, maxSize: h * 0.13, align: 'right' });
    });

  const pumpHead = (label) =>
    material(
      `pump-head:${label}`,
      512,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#c4c8cd';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d9d3c2';
        ctx.fillRect(w * 0.05, h * 0.06, w * 0.9, h * 0.6);
        ctx.fillStyle = '#2b2f33';
        ctx.fillRect(w * 0.08, h * 0.16, w * 0.6, h * 0.07);
        ctx.fillRect(w * 0.08, h * 0.46, w * 0.6, h * 0.05);
        ctx.fillStyle = '#93ad92';
        ctx.fillRect(w * 0.42, h * 0.11, w * 0.2, h * 0.24);
        ctx.fillRect(w * 0.5, h * 0.4, w * 0.09, h * 0.12);
        Array.from({ length: 12 }, (_, i) => [i % 3, Math.floor(i / 3)]).forEach(([col, row]) => {
          ctx.fillStyle = '#f3f1ea';
          ctx.fillRect(w * (0.74 + col * 0.055), h * (0.12 + row * 0.12), w * 0.045, h * 0.09);
        });
        [0.04, 0.505].forEach((x) => {
          ctx.fillStyle = ROYAL;
          ctx.fillRect(w * x, h * 0.72, w * 0.455, h * 0.22);
          ctx.fillStyle = WHITE;
          writeCentered(ctx, NAME_FONT, label, { x: w * (x + 0.2275), y: h * 0.83, maxWidth: w * 0.38, maxSize: h * 0.13 });
        });
      },
      { opaque: true, glow: false },
    );

  const pumpBody = () =>
    material(
      'pump-body',
      512,
      692,
      (ctx, w, h) => {
        ctx.fillStyle = '#c6cacf';
        ctx.fillRect(0, 0, w, h);
        Array.from({ length: 90 }, (_, i) => i).forEach((i) => {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)';
          ctx.fillRect((i * w) / 90, 0, 2, h * 0.92);
        });
        const stripesWidth = w * 0.74;
        const stripesHeight = stripesWidth / stripesAspect;
        ctx.drawImage(assets.stripesBlue, w * 0.2, h * 0.86 - stripesHeight, stripesWidth, stripesHeight);
        ctx.fillStyle = '#3a3d42';
        ctx.fillRect(0, h * 0.93, w, h * 0.07);
      },
      { opaque: true, glow: false },
    );

  const totem = (aspect) =>
    material('totem', 600, Math.round(600 / aspect), (ctx, w, h) => {
      writeCentered(ctx, NAME_FONT, 'PREÇO À VISTA', { x: w / 2, y: h * 0.055, maxWidth: w * 0.8, maxSize: h * 0.045 });
      ctx.fillRect(w * 0.04, h * 0.09, w * 0.92, h * 0.004);
      [['G', 'GASOLINA'], ['E', 'ETANOL'], ['D', 'DIESEL'], ['D', 'DIESEL S-10']].forEach(([letter, name], i) => {
        const top = h * (0.115 + i * 0.17);
        ctx.fillStyle = WHITE;
        writeCentered(ctx, NAME_FONT, letter, { x: w * 0.1, y: top + h * 0.035, maxWidth: w * 0.12, maxSize: h * 0.065 });
        writeCentered(ctx, NAME_FONT, name, { x: w * 0.2, y: top + h * 0.025, maxWidth: w * 0.55, maxSize: h * 0.032, align: 'left' });
        writeCentered(ctx, POSTO_FONT, 'COMUM', { x: w * 0.95, y: top + h * 0.027, maxWidth: w * 0.2, maxSize: h * 0.016, align: 'right' });
        ctx.fillRect(w * 0.2, top + h * 0.05, w * 0.75, h * 0.003);
        ctx.fillRect(w * 0.2, top + h * 0.065, w * 0.68, h * 0.07);
      });
      const logoWidth = w * 0.88;
      drawLogo(ctx, (w - logoWidth) / 2, h * 0.86, logoWidth, logoWidth / logoAspect);
    }, { dynamic: true });

  const mercadoLivre = (aspect) =>
    material(
      'partner:mercado-livre',
      1024,
      Math.round(1024 / aspect),
      (ctx, w, h) => {
        const logoAspect = aspectOf(assets.mercadoLivre);
        const width = Math.min(w * 0.86, h * 0.64 * logoAspect);
        const height = width / logoAspect;
        ctx.fillStyle = MERCADO_LIVRE_YELLOW;
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(assets.mercadoLivre, (w - width) / 2, (h - height) / 2, width, height);
      },
      { opaque: true },
    );

  const setGlow = (intensity) => glowing.forEach((decal) => (decal.emissiveIntensity = intensity));
  const setLogo = (name) => {
    state.logo = assets.logos[name] ?? assets.logos[DEFAULT_LOGO];
    redraws.forEach((redraw) => redraw());
  };

  return { logo, logoAspect, sign, oilChange, fuelBox, pumpHead, pumpBody, totem, mercadoLivre, setGlow, setLogo };
}
