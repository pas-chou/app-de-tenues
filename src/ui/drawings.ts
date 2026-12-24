/**
 * Les dessins de vêtements, faits pour l'app. Ils servent d'image quand il n'y a pas de photo,
 * et pour illustrer les styles. Chaque dessin remplit exactement son cadre, pour garder l'échelle.
 */
import { TYPES } from '../data/catalog';
import { hexToRgb, mix, rgbToLab } from '../engine/color';
import type { Fit, Garment, Pattern, TypeId } from '../types';

interface Drawing { w: number; h: number; body: string; under?: (c: Tone) => string; over: (c: Tone) => string; folds?: string }
interface Tone { base: string; line: string; deep: string; pale: string; accent: string }

function tone(hex: string): Tone {
  const l = rgbToLab(...hexToRgb(hex))[0];
  return {
    base: hex,
    line: l < 32 ? mix(hex, '#ffffff', 0.27) : mix(hex, '#141518', 0.36),
    deep: l < 32 ? mix(hex, '#000000', 0.45) : mix(hex, '#141518', 0.24),
    pale: l > 80 ? mix(hex, '#141518', 0.07) : mix(hex, '#ffffff', 0.16),
    accent: l > 62 ? mix(hex, '#1f2a44', 0.8) : '#f1efe9',
  };
}
const seam = (d: string, c: string, w = 1.6, o = 0.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const stitch = (d: string, c: string) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="4 3" stroke-linecap="round" opacity=".85"/>`;
const shape = (d: string, f: string, s = '') => `<path d="${d}" fill="${f}" ${s}/>`;
const dot = (x: number, y: number, r: number, f: string, s: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="1"/>`;

const TEE = 'M112 10C132 30 180 30 200 10L238 24C266 38 293 88 308 122L262 148L243 121C238 160 240 222 245 273C205 281 107 281 67 273C72 222 74 160 69 121L50 148L4 122C19 88 46 38 74 24Z';
const teeOver = (c: Tone) =>
  shape('M112 10C134 18 178 18 200 10C180 30 132 30 112 10Z', c.deep) + seam('M112 10C132 30 180 30 200 10', c.pale, 6, 1) + seam('M108 13C129 37 183 37 204 13', c.line, 1.4)
  + seam('M74 24C84 58 80 92 69 121', c.line) + seam('M238 24C228 58 232 92 243 121', c.line)
  + seam('M11 116L56 141', c.line, 1.3) + seam('M301 116L256 141', c.line, 1.3) + seam('M68 265C108 273 204 273 244 265', c.line, 1.3);
const teeFolds = 'M100 130C120 170 112 220 96 256M214 120C196 160 204 214 218 252M150 210C162 236 160 256 154 270M52 70C44 88 40 100 36 116M260 70C268 88 272 100 276 116';

const LONG = 'M122 14C142 34 188 34 208 14L246 28C270 40 282 92 296 150C308 200 318 234 326 266L292 278C278 238 258 182 242 134C240 184 242 236 246 280C206 288 124 288 84 280C88 236 90 184 88 134C72 182 52 238 38 278L4 266C12 234 22 200 34 150C48 92 60 40 84 28Z';
const longSeams = (c: Tone) => seam('M84 28C94 62 94 100 88 134', c.line) + seam('M246 28C236 62 236 100 242 134', c.line);
const longFolds = 'M112 130C130 172 122 214 108 250M220 120C202 160 208 212 222 252M60 110C52 150 40 200 28 244M270 110C278 150 290 200 302 244M160 200C172 226 170 252 164 270';
const cuffs = (c: Tone) => shape('M8 250L43 263L38 278L4 266Z', c.pale) + shape('M322 250L287 263L292 278L326 266Z', c.pale) + seam('M8 250L43 263', c.line) + seam('M322 250L287 263', c.line);
const ribs = (x1: number, x2: number, y1: number, y2: number, c: string, step = 5) => {
  let d = ''; for (let x = x1; x <= x2; x += step) d += `M${x} ${y1}L${x} ${y2}`; return seam(d, c, 1, 0.45);
};

const SHIRT = 'M132 14L198 14L240 32C264 46 278 92 292 152C304 204 314 242 322 276L288 287C274 244 256 186 238 132C236 194 238 246 243 294C214 306 200 298 165 298C130 298 116 306 87 294C92 246 94 194 92 132C74 186 56 244 42 287L8 276C16 242 26 204 38 152C52 92 66 46 90 32Z';
const collar = (c: Tone) =>
  shape('M132 14C150 6 180 6 198 14L165 46Z', c.deep) + shape('M131 11L165 47L146 72L114 27Z', c.pale, `stroke="${c.line}" stroke-width="1.5" stroke-linejoin="round"`)
  + shape('M199 11L165 47L184 72L216 27Z', c.pale, `stroke="${c.line}" stroke-width="1.5" stroke-linejoin="round"`);
const buttons = (x: number, ys: number[], c: Tone, r = 2.6) => ys.map((y) => dot(x, y, r, c.pale, c.line)).join('');

const TROUSER = 'M42 6L142 6C148 52 160 108 161 160L168 402L104 406L94 170L90 170L80 406L16 402L23 160C24 108 36 52 42 6Z';
const trouserFolds = 'M56 70C62 140 52 240 46 370M128 70C122 140 132 240 138 370M92 130C80 150 66 158 46 160M92 130C104 150 118 158 138 160';
const SHOE_L = 'M54 8C76 6 90 26 92 58C93 84 86 104 88 132C90 168 82 212 52 214C22 214 16 172 18 134C20 104 16 88 18 58C20 28 32 8 54 8Z';
const shoes = (one: string) => `<g>${one}</g><g transform="translate(224 0) scale(-1 1)">${one}</g>`;
const mirror = (d: string, w: number) => {
  // Miroir horizontal d'un tracé en coordonnées absolues.
  let x = true; return d.replace(/[A-Za-z]|-?\d+(?:\.\d+)?/g, (t) => { if (/[A-Za-z]/.test(t)) { x = true; return t; } const v = x ? String(w - Number(t)) : t; x = !x; return v; });
};
const pair = (d: string) => `${d} ${mirror(d, 224)}`;

const COAT = 'M128 10L212 10L254 30C278 44 290 100 304 168C314 218 322 256 330 292L292 304C280 262 264 204 250 150C252 236 262 330 270 414C220 424 120 424 70 414C78 330 88 236 90 150C76 204 60 262 48 304L10 292C18 256 26 218 36 168C50 100 62 44 86 30Z';

const D: Record<TypeId, Drawing> = {
  tshirt: { w: 312, h: 280, body: TEE, over: teeOver, folds: teeFolds },
  maillot: {
    w: 312, h: 280, body: TEE, folds: teeFolds,
    over: (c) => shape('M112 10L156 48L200 10C178 18 134 18 112 10Z', c.deep) + seam('M112 10L156 48L200 10', c.accent, 6, 1)
      + seam('M74 24C84 58 80 92 69 121', c.line) + seam('M238 24C228 58 232 92 243 121', c.line)
      + seam('M8 119L53 145', c.accent, 6, 1) + seam('M304 119L259 145', c.accent, 6, 1) + seam('M74 124C78 170 74 222 71 268', c.accent, 5, 0.95) + seam('M238 124C234 170 238 222 241 268', c.accent, 5, 0.95),
  },
  polo: {
    w: 312, h: 280, body: TEE, folds: teeFolds,
    over: (c) => shape('M112 10C134 18 178 18 200 10L156 34Z', c.deep) + shape('M146 32L166 32L166 98L146 98Z', c.pale, `stroke="${c.line}" stroke-width="1.3"`) + buttons(156, [52, 74], c)
      + shape('M110 8L156 36L140 60L96 20Z', c.pale, `stroke="${c.line}" stroke-width="1.5" stroke-linejoin="round"`) + shape('M202 8L156 36L172 60L216 20Z', c.pale, `stroke="${c.line}" stroke-width="1.5" stroke-linejoin="round"`)
      + seam('M74 24C84 58 80 92 69 121', c.line) + seam('M238 24C228 58 232 92 243 121', c.line) + seam('M9 119L54 144', c.pale, 7, 1) + seam('M303 119L258 144', c.pale, 7, 1)
      + seam('M14 112L59 138', c.line, 1.2) + seam('M298 112L253 138', c.line, 1.2) + seam('M68 266C108 274 204 274 244 266', c.line, 1.3),
  },
  chemise: {
    w: 330, h: 304, body: SHIRT, folds: longFolds,
    over: (c) => seam('M90 32C100 66 98 100 92 132', c.line) + seam('M240 32C230 66 232 100 238 132', c.line)
      + seam('M157 60L157 297', c.line, 1.3) + seam('M173 60L173 297', c.line, 1.3) + collar(c) + buttons(165, [84, 122, 160, 198, 236, 274], c)
      + shape('M194 96L228 96L228 130L211 139L194 130Z', 'none', `stroke="${c.line}" stroke-width="1.4"`)
      + seam('M12 258L47 270', c.line) + seam('M318 258L283 270', c.line) + dot(38, 277, 2.2, c.pale, c.line) + dot(292, 277, 2.2, c.pale, c.line),
  },
  pull: {
    w: 330, h: 286, body: LONG, folds: longFolds,
    over: (c) => shape('M122 14C144 22 186 22 208 14C188 34 142 34 122 14Z', c.deep) + seam('M120 13C141 38 189 38 210 13', c.pale, 10, 1) + seam('M112 19C136 50 194 50 218 19', c.line, 1.3)
      + longSeams(c) + shape('M84 266C124 274 206 274 246 266L246 280C206 288 124 288 84 280Z', c.pale) + ribs(90, 242, 270, 282, c.line) + seam('M84 266C124 274 206 274 246 266', c.line, 1.3) + cuffs(c)
      + `<g opacity=".28">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => stitch(`M${100 + i * 16} ${i === 3 || i === 4 || i === 5 ? 64 : 48}L${100 + i * 16} 262`, c.line)).join('')}</g>`,
  },
  sweat: {
    w: 330, h: 286, body: LONG, folds: longFolds,
    over: (c) => longSeams(c)
      + shape('M112 22C116 -4 214 -4 218 22C226 44 206 66 165 76C124 66 104 44 112 22Z', c.pale, `stroke="${c.line}" stroke-width="1.6"`)
      + shape('M132 22C138 6 192 6 198 22C198 42 184 58 165 66C146 58 132 42 132 22Z', c.deep) + seam('M165 66L165 76', c.line)
      + seam('M150 66C148 88 150 102 147 122', c.accent, 3, 0.9) + seam('M180 66C182 90 179 100 183 116', c.accent, 3, 0.9)
      + shape('M112 256L122 202C140 196 190 196 208 202L218 256Z', c.base, `stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`)
      + shape('M84 266C124 274 206 274 246 266L246 280C206 288 124 288 84 280Z', c.pale) + ribs(90, 242, 270, 282, c.line) + cuffs(c),
  },
  veste: {
    w: 330, h: 290, body: LONG.replaceAll('280', '284').replace('288 124 288', '291 124 291'), folds: longFolds,
    over: (c) => longSeams(c) + shape('M122 14C146 22 184 22 208 14L165 52Z', c.deep)
      + shape('M120 11L165 54L142 80L100 22Z', c.pale, `stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`) + shape('M210 11L165 54L188 80L230 22Z', c.pale, `stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`)
      + seam('M165 54L165 286', c.line, 2.4, 1) + stitch('M156 64L156 266', c.line) + stitch('M174 64L174 266', c.line)
      + shape('M104 104L146 104L146 138L125 148L104 138Z', 'none', `stroke="${c.line}" stroke-width="1.6"`) + shape('M184 104L226 104L226 138L205 148L184 138Z', 'none', `stroke="${c.line}" stroke-width="1.6"`)
      + seam('M104 116L146 116M184 116L226 116', c.line, 1.3) + seam('M92 96C130 90 200 90 238 96', c.line, 1.3)
      + shape('M84 264C124 272 206 272 246 264L246 284C206 291 124 291 84 284Z', c.pale) + seam('M84 264C124 272 206 272 246 264', c.line) + cuffs(c) + buttons(165, [276], c, 3.4) + buttons(125, [124], c) + buttons(205, [124], c),
  },
  blazer: {
    w: 330, h: 306, body: 'M126 12L204 12L246 30C270 44 282 96 296 154C306 202 316 240 324 272L290 284C276 244 256 188 240 136C238 196 244 250 252 292C226 304 190 302 172 290L165 246L158 290C140 302 104 304 78 292C86 250 92 196 90 136C74 188 54 244 40 284L6 272C14 240 24 202 34 154C48 96 60 44 84 30Z', folds: longFolds,
    over: (c) => longSeams(c) + shape('M126 12C148 20 182 20 204 12L166 168Z', c.deep)
      + shape('M126 12L165 172L132 118L106 92L118 78L100 66Z', c.pale, `stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`) + shape('M204 12L165 172L198 118L224 92L212 78L230 66Z', c.pale, `stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`)
      + seam('M165 172L165 248', c.line, 2) + buttons(172, [186, 222], c, 4) + seam('M196 118L224 113', c.line, 3)
      + shape('M98 212L144 216L143 228L97 224Z', c.pale, `stroke="${c.line}" stroke-width="1.3"`) + shape('M232 212L186 216L187 228L233 224Z', c.pale, `stroke="${c.line}" stroke-width="1.3"`)
      + buttons(34, [266, 258], c, 2) + buttons(296, [266, 258], c, 2),
  },
  manteau: {
    w: 340, h: 424, body: COAT, folds: 'M112 160C126 240 112 330 104 400M228 160C214 240 230 330 236 400M62 120C54 170 42 220 32 270M278 120C286 170 298 220 308 270M190 290C196 340 192 380 196 414',
    over: (c) => seam('M86 30C98 70 98 112 90 150', c.line) + seam('M254 30C242 70 242 112 250 150', c.line)
      + shape('M128 10C150 18 190 18 212 10L172 150Z', c.deep)
      + shape('M126 8L172 152L130 108L98 94L112 72L92 60Z', c.pale, `stroke="${c.line}" stroke-width="1.7" stroke-linejoin="round"`) + shape('M214 8L172 152L210 108L242 94L228 72L248 60Z', c.pale, `stroke="${c.line}" stroke-width="1.7" stroke-linejoin="round"`)
      + seam('M172 152C174 240 176 330 178 420', c.line, 2.2, 1) + buttons(186, [172, 218, 264], c, 4.6) + buttons(152, [172, 218, 264], c, 4.6)
      + shape('M94 252L136 258L134 274L92 268Z', c.pale, `stroke="${c.line}" stroke-width="1.4"`) + shape('M246 252L208 258L210 274L248 268Z', c.pale, `stroke="${c.line}" stroke-width="1.4"`)
      + seam('M16 272L54 284M324 272L286 284', c.line),
  },
  pantalon: {
    w: 184, h: 408, body: TROUSER, folds: trouserFolds,
    over: (c) => seam('M39 24C74 28 110 28 145 24', c.line) + seam('M92 26L92 96C92 116 84 122 76 122', c.line) + seam('M92 122L92 168', c.line)
      + seam('M38 34C46 60 40 78 32 90M146 34C138 60 144 78 152 90', c.line) + seam('M58 60C56 170 50 290 48 402M126 60C128 170 134 290 136 402', c.line, 1.5, 0.55) + buttons(92, [16], c, 3)
      + shape('M56 4L62 4L62 28L56 28ZM122 4L128 4L128 28L122 28Z', c.pale, `stroke="${c.line}" stroke-width="1"`),
  },
  jean: {
    w: 184, h: 408, body: TROUSER, folds: trouserFolds,
    under: (c) => `<ellipse cx="54" cy="130" rx="22" ry="86" fill="${mix(c.base, '#ffffff', 0.35)}" opacity=".32"/><ellipse cx="130" cy="130" rx="22" ry="86" fill="${mix(c.base, '#ffffff', 0.35)}" opacity=".32"/><ellipse cx="48" cy="262" rx="16" ry="40" fill="#fff" opacity=".1"/><ellipse cx="136" cy="262" rx="16" ry="40" fill="#fff" opacity=".1"/>`,
    over: (c) => { const o = '#c79a5b'; return seam('M39 24C74 28 110 28 145 24', c.line) + seam('M92 26L92 168', c.line) + stitch('M86 28L86 92C84 108 78 114 72 116', o)
      + stitch('M40 28C74 32 110 32 144 28', o) + seam('M66 28C64 50 48 60 34 60M118 28C120 50 136 60 150 60', c.line) + stitch('M62 30C60 47 46 56 35 57M122 30C124 47 138 56 149 57', o)
      + stitch('M20 394L79 398M164 394L105 398', o) + buttons(92, [15], { ...c, pale: '#c79a5b' }, 3.6) + shape('M54 3L60 3L60 28L54 28ZM124 3L130 3L130 28L124 28Z', c.base, `stroke="${c.line}" stroke-width="1"`); },
  },
  jogging: {
    w: 184, h: 408, body: 'M40 6L144 6C152 52 166 108 166 160C168 240 164 320 156 380L156 402L112 406L110 384C106 310 98 240 94 170L90 170C86 240 78 310 74 384L72 406L28 402L28 380C20 320 16 240 18 160C18 108 32 52 40 6Z', folds: trouserFolds + 'M40 360C48 350 60 350 70 362M144 360C136 350 124 350 114 362',
    over: (c) => shape('M40 6L144 6L147 26C110 30 74 30 37 26Z', c.pale) + ribs(44, 142, 9, 25, c.line) + seam('M37 26C74 30 110 30 147 26', c.line)
      + seam('M86 24C82 44 84 54 80 70M98 24C102 42 99 52 104 64', c.accent, 3, 0.95) + seam('M92 40L92 168', c.line, 1.2, 0.6)
      + seam('M34 40C22 100 20 180 26 260C28 310 30 350 32 380M150 40C162 100 164 180 158 260C156 310 154 350 152 380', c.accent, 4, 0.9)
      + shape('M28 380L74 384L72 406L28 402ZM156 380L110 384L112 406L156 402Z', c.pale) + ribs(32, 72, 384, 402, c.line) + ribs(114, 154, 384, 402, c.line),
  },
  short: {
    w: 208, h: 192, body: 'M46 6L162 6C172 50 190 110 202 178L116 188L106 104L102 104L92 188L6 178C18 110 36 50 46 6Z', folds: 'M64 50C56 100 46 140 38 174M144 50C152 100 162 140 170 174M104 86C88 104 70 108 40 108M104 86C120 104 138 108 168 108',
    over: (c) => shape('M46 6L162 6L167 26C124 31 84 31 41 26Z', c.pale) + ribs(50, 160, 9, 25, c.line, 6) + seam('M41 26C84 31 124 31 167 26', c.line) + seam('M104 28L104 102', c.line)
      + seam('M96 24C92 42 96 50 90 64M112 24C116 40 112 48 118 58', c.accent, 3, 0.95) + seam('M38 40C46 66 38 84 26 96M170 40C162 66 170 84 182 96', c.line) + seam('M8 168L93 178M200 168L115 178', c.line, 1.3),
  },
  jupe: {
    w: 224, h: 240, body: 'M66 6L158 6C168 60 196 150 220 226C160 244 64 244 4 226C28 150 56 60 66 6Z', folds: 'M86 40C74 110 54 180 42 230M138 40C150 110 170 180 182 230M112 40C112 110 108 180 106 238',
    over: (c) => shape('M66 6L158 6L162 28C128 33 96 33 62 28Z', c.pale) + seam('M62 28C96 33 128 33 162 28', c.line) + seam('M84 32C72 110 52 180 38 232M140 32C152 110 172 180 186 232M112 34L112 238', c.line, 1.5, 0.55) + seam('M7 217C66 234 158 234 217 217', c.line, 1.3),
  },
  robe: {
    w: 268, h: 400, body: 'M98 8C112 34 156 34 170 8L200 20C222 34 236 66 246 96L208 114L196 96C192 124 190 146 192 168C204 236 236 320 258 382C184 402 84 402 10 382C32 320 64 236 76 168C78 146 76 124 72 96L60 114L22 96C32 66 46 34 68 20Z', folds: 'M100 180C88 250 60 330 48 384M168 180C180 250 208 330 220 384M134 180C134 260 128 330 126 392M96 90C104 120 104 146 98 164',
    over: (c) => shape('M98 8C116 16 152 16 170 8C154 34 114 34 98 8Z', c.deep) + seam('M98 8C112 34 156 34 170 8', c.pale, 5, 1) + seam('M68 20C78 48 76 74 72 96M200 20C190 48 192 74 196 96', c.line)
      + shape('M75 160C112 168 156 168 193 160L192 176C156 184 112 184 76 176Z', c.pale, `stroke="${c.line}" stroke-width="1.2"`) + seam('M28 90L64 107M240 90L204 107', c.line, 1.3) + seam('M14 372C86 391 182 391 254 372', c.line, 1.3),
  },
  baskets: {
    w: 224, h: 220, body: pair(SHOE_L),
    over: (c) => { const sole = mix(c.base, '#ffffff', 0.8); return shoes(shape(SHOE_L, sole, `stroke="${mix(c.line, '#777777', 0.4)}" stroke-width="1.6"`) + shape('M54 15C72 14 83 32 85 60C86 84 79 104 81 132C83 164 76 206 52 207C29 207 23 168 25 134C27 104 23 86 25 60C27 32 36 15 54 15Z', c.base)
      + shape('M54 15C70 14 80 28 83 50C64 42 44 42 27 50C30 30 40 15 54 15Z', c.pale) + shape('M38 60C48 54 62 54 72 60L69 140C62 146 48 146 41 140Z', c.pale, `stroke="${c.line}" stroke-width="1.3"`)
      + shape('M34 158C40 148 68 148 74 158C78 184 70 202 53 203C36 202 30 184 34 158Z', '#1c1d21') + shape('M38 164C44 156 64 156 70 164C72 182 66 196 53 197C41 196 36 182 38 164Z', '#34363c')
      + seam('M38 70L72 78M72 70L38 78M38 88L72 96M72 88L38 96M39 106L71 114M71 106L39 114M40 124L70 131M70 124L40 131', c.accent === '#f1efe9' ? '#f1efe9' : '#ffffff', 4, 1) + seam('M38 70L72 78M38 88L72 96M39 106L71 114M40 124L70 131', c.line, 1, 0.5)
      + seam('M26 110C30 130 28 150 27 164M84 110C78 130 80 150 80 164', c.line)); },
  },
  habillees: {
    w: 224, h: 220, body: pair('M55 6C72 8 82 36 84 68C85 92 78 110 80 138C82 172 76 212 53 214C30 214 24 172 26 138C28 110 21 92 22 68C24 36 38 8 55 6Z'),
    over: (c) => { const L = 'M55 6C72 8 82 36 84 68C85 92 78 110 80 138C82 172 76 212 53 214C30 214 24 172 26 138C28 110 21 92 22 68C24 36 38 8 55 6Z'; return shoes(shape(L, c.deep) + shape('M55 11C69 13 78 38 80 68C81 92 74 110 76 138C78 170 72 206 53 208C34 208 28 170 30 138C32 110 25 92 26 68C28 38 41 13 55 11Z', c.base)
      + seam('M27 62C42 54 64 54 79 62', c.line, 1.8) + stitch('M28 67C43 59 63 59 78 67', c.line) + shape('M40 92C46 86 60 86 66 92L64 142C58 148 48 148 42 142Z', c.pale, `stroke="${c.line}" stroke-width="1.4"`)
      + seam('M41 100L65 104M65 100L41 104M41 114L65 118M65 114L41 118M42 128L64 132M64 128L42 132', c.deep, 3, 1) + shape('M37 160C42 152 64 152 69 160C72 184 66 202 53 203C40 202 34 184 37 160Z', '#a5835c') + seam('M37 160C42 152 64 152 69 160', c.line)
      + `<ellipse cx="44" cy="34" rx="5" ry="15" fill="#fff" opacity=".22" transform="rotate(14 44 34)"/>`); },
  },
  bottines: {
    w: 224, h: 232, body: pair('M55 6C76 8 88 34 90 66C91 90 86 106 88 134C92 178 88 224 54 226C20 224 16 178 20 134C22 106 17 90 18 66C20 34 34 8 55 6Z'),
    over: (c) => { const L = 'M55 6C76 8 88 34 90 66C91 90 86 106 88 134C92 178 88 224 54 226C20 224 16 178 20 134C22 106 17 90 18 66C20 34 34 8 55 6Z'; return shoes(shape(L, mix(c.deep, '#000000', 0.3)) + shape('M55 13C72 15 82 38 84 66C85 90 80 106 82 134C86 174 82 217 54 219C26 217 22 174 26 134C28 106 23 90 24 66C26 38 38 15 55 13Z', c.base)
      + seam('M25 76C42 66 66 66 83 76', c.line, 1.8) + shape('M42 84C48 78 60 78 66 84L70 150L38 150Z', c.pale, `stroke="${c.line}" stroke-width="1.4"`)
      + seam('M42 92L67 98M66 92L41 98M41 108L68 114M67 108L40 114M40 124L69 130M68 124L39 130M39 139L69 145M69 139L39 145', c.line, 2.6, 1)
      + shape('M32 156C40 146 68 146 76 156C82 186 74 211 54 212C34 211 26 186 32 156Z', c.deep, `stroke="${c.line}" stroke-width="2"`) + shape('M50 206L58 206L59 222L49 222Z', c.pale)
      + `<ellipse cx="42" cy="40" rx="6" ry="15" fill="#fff" opacity=".16" transform="rotate(16 42 40)"/>`); },
  },
  sandales: {
    w: 224, h: 220, body: pair(SHOE_L),
    over: (c) => shoes(shape(SHOE_L, '#b08c63', 'stroke="#7f6141" stroke-width="2"') + shape('M54 16C70 15 82 34 84 60C85 86 79 104 81 132C82 166 76 205 52 206C30 205 24 166 26 134C28 104 24 86 26 60C28 34 38 17 54 16Z', '#c8a67c')
      + shape('M20 64C40 52 70 52 90 64L88 98C68 88 42 88 21 98Z', c.base, `stroke="${c.line}" stroke-width="1.5"`) + shape('M20 134C40 124 68 124 88 134L88 154C68 146 40 146 19 154Z', c.base, `stroke="${c.line}" stroke-width="1.5"`)
      + shape('M72 128L84 130L84 148L72 146Z', '#c9ccd0', 'stroke="#80858b" stroke-width="1.2"')),
  },
  casquette: {
    w: 214, h: 150, body: 'M12 100C10 44 46 8 98 8C146 8 176 40 180 88C200 94 212 108 210 122C208 134 190 138 168 132C146 126 120 122 92 122C58 122 30 118 12 100Z', folds: 'M52 34C40 52 34 72 34 94M140 32C152 48 158 66 160 84',
    over: (c) => shape('M92 100C124 92 156 86 180 88C200 94 212 108 210 122C208 134 190 138 168 132C146 126 120 122 92 122C84 116 84 106 92 100Z', c.pale, `stroke="${c.line}" stroke-width="1.6"`)
      + seam('M98 8C74 34 64 70 66 118M98 8C120 32 132 60 136 92', c.line) + stitch('M100 108C132 100 164 98 200 110M104 115C136 109 168 108 198 120', c.line) + dot(98, 8, 4.5, c.pale, c.line)
      + shape('M90 46C96 40 116 40 121 47L124 70C118 76 100 77 93 72Z', c.accent) + buttons(48, [46], c, 2.4),
  },
  bonnet: {
    w: 176, h: 172, body: 'M14 116C12 44 48 6 88 6C128 6 164 44 162 116L168 122L166 164C120 170 56 170 10 164L8 122Z', folds: 'M50 40C40 66 38 90 38 112M126 40C136 66 138 90 138 112M88 20L88 112',
    over: (c) => `<g opacity=".7">${[24, 40, 56, 72, 88, 104, 120, 136, 152].map((x) => seam(`M${x} 116C${x} 76 ${88 + (x - 88) * 0.6} 34 88 10`, c.line, 1.3, 0.6)).join('')}</g>`
      + shape('M8 120C56 128 120 128 168 120L166 164C120 170 56 170 10 164Z', c.pale, `stroke="${c.line}" stroke-width="1.6"`) + ribs(16, 162, 127, 164, c.line, 6),
  },
  echarpe: {
    w: 150, h: 320, body: 'M75 4C112 4 138 26 136 56C134 76 122 90 112 100C120 160 126 226 130 292L86 296C82 236 78 176 74 122C70 170 66 210 62 252L20 248C26 194 30 146 38 100C24 90 14 76 14 56C12 26 38 4 75 4Z', folds: 'M50 20C34 40 34 66 52 88M100 20C116 40 116 66 98 88M98 120C104 180 106 240 108 290M50 110C46 160 42 204 40 246',
    over: (c) => shape('M75 26C94 26 108 36 106 52C100 66 88 74 75 76C62 74 50 66 44 52C42 36 56 26 75 26Z', c.deep) + seam('M30 88C54 108 96 108 120 88', c.line) + seam('M74 122C76 112 78 106 82 102', c.line)
      + shape('M85 276L129 272L130 292L86 296Z', c.pale) + shape('M22 232L64 236L62 252L20 248Z', c.pale)
      + seam('M88 296L89 318M96 295L97 319M104 295L105 317M112 294L114 318M120 293L122 316M128 292L130 315M22 248L20 272M30 249L28 274M38 250L37 272M46 250L45 275M54 251L53 273M61 252L61 274', c.base, 4, 1),
  },
};

function pattern(p: Pattern, c: Tone, w: number, h: number): string {
  const box = `<rect width="${w}" height="${h}" fill="url(#p)"/>`;
  const def = (size: number, inner: string, extra = '') => `<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" ${extra}>${inner}</pattern></defs>${box}`;
  const a = c.accent;
  switch (p) {
    case 'raye': return def(22, `<rect y="7" width="22" height="7" fill="${a}" opacity=".88"/>`);
    case 'rayelarge': return def(56, `<rect y="14" width="56" height="26" fill="${a}" opacity=".9"/>`);
    case 'jacquard': return def(40, `<path d="M0 6h40M0 34h40" stroke="${a}" stroke-width="2.4"/><path d="M20 10l8 10l-8 10l-8 -10z" fill="${a}" opacity=".9"/><path d="M0 14l5 6l-5 6zM40 14l-5 6l5 6z" fill="${a}" opacity=".7"/>`);
    case 'carreaux': return def(44, `<rect width="18" height="44" fill="${a}" opacity=".26"/><rect width="44" height="18" fill="${a}" opacity=".26"/><path d="M31 0V44M0 31H44" stroke="${a}" stroke-width="2.2" opacity=".55"/>`);
    case 'pois': return def(26, `<circle cx="7" cy="7" r="4" fill="${a}"/><circle cx="20" cy="20" r="4" fill="${a}"/>`);
    case 'fleuri': {
      const f = (x: number, y: number, r: number, k: string) => [0, 72, 144, 216, 288].map((d) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * 0.55}" ry="${r}" fill="${k}" transform="rotate(${d} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="#e0b13c"/>`;
      return def(60, f(16, 18, 7, a) + f(44, 46, 8, mix(a, '#c3292d', 0.35)) + `<path d="M36 12q8 -6 12 4q-8 4 -12 -4M8 46q8 -6 12 4q-8 4 -12 -4" fill="#5f7f5a"/>`);
    }
    case 'camouflage': return def(90, `<path d="M8 12q22 -14 36 2t22 12q-10 18 -30 12t-28 -26M60 52q18 -10 26 4t-8 22q-20 4 -26 -8t8 -18M6 62q14 -8 24 2t-2 18q-18 6 -24 -4t2 -16" fill="${mix(c.base, '#23281c', 0.55)}"/><path d="M50 6q16 -6 24 6t-10 14q-18 0 -14 -20M20 44q14 -6 22 4t-8 14q-18 0 -14 -18" fill="${mix(c.base, '#cdbf94', 0.45)}"/>`);
    default: return '';
  }
}
const FIT_W: Record<Fit, number> = { ample: 1.1, normale: 1, pres: 0.9 };
const fits = (t: TypeId) => !['chaussures', 'chapeau', 'echarpe'].includes(TYPES[t].slot);

export type Look = Pick<Garment, 'type' | 'color' | 'pattern' | 'fit'>;
export function drawingAspect(l: Pick<Look, 'type' | 'fit'>): number {
  const d = D[l.type];
  return (d.w / d.h) * (fits(l.type) ? FIT_W[l.fit] : 1);
}
const svgCache = new Map<string, string>();
export function drawingSvg(l: Look): string {
  const key = `${l.type}|${l.color}|${l.pattern}|${l.fit}`;
  const hit = svgCache.get(key);
  if (hit) return hit;
  const d = D[l.type], c = tone(l.color);
  const w = Math.round(d.w * (fits(l.type) ? FIT_W[l.fit] : 1));
  const torso = ['haut', 'maille', 'robe'].includes(TYPES[l.type].slot);
  const mark = l.pattern === 'logo' ? (torso ? `<g fill="${c.accent}"><rect x="${d.w / 2 + 22}" y="${84}" width="22" height="6" rx="1"/><rect x="${d.w / 2 + 22}" y="${94}" width="14" height="6" rx="1"/></g>` : '')
    : l.pattern === 'imprime' ? (torso ? `<g transform="translate(${d.w / 2} 138)" fill="${c.accent}"><circle r="38"/><path d="M-38 0A38 38 0 0 0 38 0Z" fill="${mix(c.base, '#141518', 0.45)}"/><path d="M-52 10H52M-46 22H46M-36 34H36" stroke="${c.accent}" stroke-width="5"/></g>` : pattern('pois', c, d.w, d.h)) : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${d.h * 2}" viewBox="0 0 ${d.w} ${d.h}" preserveAspectRatio="none">`
    + `<defs><clipPath id="c"><path d="${d.body}"/></clipPath><linearGradient id="l" x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stop-color="#fff" stop-opacity=".17"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>`
    + `<g clip-path="url(#c)">${shape(d.body, c.base)}${d.under?.(c) ?? ''}${pattern(l.pattern, c, d.w, d.h)}${mark}`
    + (d.folds ? `<path d="${d.folds}" fill="none" stroke="#000" stroke-width="13" stroke-linecap="round" opacity=".055"/><path d="${d.folds}" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" opacity=".07"/><path d="${d.folds}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".08" transform="translate(-8 -2)"/>` : '')
    + `</g>${d.over(c)}<path d="${d.body}" fill="url(#l)"/>${fits(l.type) || l.type === 'bonnet' ? `<path d="${d.body}" fill="none" stroke="${c.line}" stroke-width="1.6" opacity=".6"/>` : ''}</svg>`;
  svgCache.set(key, svg);
  return svg;
}
const urlCache = new Map<string, string>();
export function drawingUrl(l: Look): string {
  const svg = drawingSvg(l);
  let u = urlCache.get(svg);
  if (!u) { u = `data:image/svg+xml,${encodeURIComponent(svg)}`; urlCache.set(svg, u); }
  return u;
}
