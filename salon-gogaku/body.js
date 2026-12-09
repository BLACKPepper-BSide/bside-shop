import {button} from './ui.js';

// Continuous silhouettes and positional zones based on the supplied front/back reference.
const half = 'C124 7 139 21 141 40 C143 59 134 77 124 83 C122 104 126 107 142 110 C161 114 176 123 179 145 C181 166 183 186 191 205 C200 224 196 242 207 260 C212 268 219 279 217 290 C215 304 207 306 200 300 C187 289 184 275 182 264 C165 239 162 224 156 211 L149 186 C144 203 144 217 149 231 C166 272 160 308 153 339 C150 353 149 362 151 375 C156 401 145 425 144 445 C144 455 148 464 157 473 C166 481 172 487 168 492 C162 501 138 499 128 495 C115 491 116 480 116 468 C117 452 117 432 114 417 C111 393 114 371 114 362 C114 339 113 321 110 302';
function mirrorPath(path) {
  let x = true;
  return path.replace(/-?\d+(?:\.\d+)?/g, n => {
    const value = x ? 220 - Number(n) : Number(n);
    x = !x;
    return value;
  });
}
// One outline per half, joined by the same fill. Only the outer contour is stroked.
const sideContour = `M110 7 ${half}`;
const silhouettes = sideContour + ' L110 7Z' + mirrorPath(sideContour) + ' L110 7Z';
const outline = sideContour + ' ' + mirrorPath(sideContour);

function emitZone(key, path, partName, selected, transform = '') {
  return `<path class="zone ${selected.has(key) || selected.has('whole') ? 'painted' : ''}" data-zone="${key}" d="${path}" ${transform ? `transform="${transform}"` : ''} role="button" tabindex="0" aria-label="${partName(key)}" aria-pressed="${selected.has(key)}"/>`;
}

function bodySide(back) {
  return [
    ['shoulder', 'M126 106 Q151 100 181 120 L190 151 Q173 172 149 158 Q126 145 126 106Z'],
    ['upperarm', 'M149 158 Q173 172 190 151 L198 201 Q179 193 161 213 L149 186Z'],
    ['forearm','M161 213 Q176 193 198 201 L217 257 L182 267 Z'],
    ...(!back ? [['palm','M182 267 L217 254 L230 322 L181 322 Z']] : []),
    ['thigh', back ? 'M110 272 Q132 295 161 278 L160 350 Q135 333 112 351Z' : 'M110 295 Q135 272 161 277 L160 350 Q135 333 112 351Z'],
    ['knee','M109 351 Q136 331 160 350 L159 381 Q136 393 109 376Z'],
    [back ? 'calf' : 'shin','M109 376 Q136 393 159 381 L149 451 Q134 444 113 451Z'],
    ['ankle','M113 451 Q134 444 149 451 L157 467 Q134 461 112 467Z'],
    ...(!back ? [['topfoot','M112 467 Q134 461 158 467 L181 506 L111 506Z']] : []),
    ...(back ? [
      ['blades','M114 136 Q133 134 148 156 Q151 180 147 196 Q133 195 119 187 Q115 185 114 181Z'],
      ['buttocks','M110 253 Q131 244 153 239 L165 274 Q141 298 110 284Z'],
    ] : []),
  ];
}

function torso(back, label, sideLabels, selected, partName) {
  const id = back ? 'back-clip' : 'front-clip';
  const core = [
    ['head','M70 0H150V83Q110 102 70 83Z'],
    ['neck','M86 85 Q110 98 134 85 L133 109 Q110 121 87 109Z'],
    ...(back ? [
      ['back','M68 114 Q110 128 152 114 L151 215 Q110 204 69 215Z'],
      ['waist','M69 215 Q110 204 151 215 L156 238 Q136 243 110 253 Q84 243 64 238Z'],
    ] : []),
  ];
  const zones = bodySide(back).map(([key,path]) => {
    const screenRight = back ? 'R' : 'L';
    const screenLeft = back ? 'L' : 'R';
    return emitZone(`${key}-${screenRight}`,path,partName,selected)
      + emitZone(`${key}-${screenLeft}`,path,partName,selected,'translate(220 0) scale(-1 1)');
  }).join('');
  return `<figure class="body-front"><svg viewBox="1 5 218 495" aria-label="${label}">
    <defs><clipPath id="${id}"><path d="${silhouettes}"/></clipPath></defs>
    <path d="${silhouettes}" class="silhouette ${selected.has('whole') ? 'painted' : ''}"/>
    <g clip-path="url(#${id})">${core.map(([key,path])=>emitZone(key,path,partName,selected)).join('')}${zones}</g>
    <path d="${outline}" class="contour"/>
    ${!back ? '<path d="M67 232 Q110 254 153 232" class="contour seam"/>' : ''}
  </svg><figcaption>${label} <span>${sideLabels}</span></figcaption></figure>`;
}

const solePath = 'M15 47 C10 35 9 25 13 20 C12 14 15 10 19 11 C20 6 25 5 28 8 C30 1 37 2 40 7 C44 -1 54 1 57 10 C58 16 54 19 55 22 C62 32 58 44 52 56 C45 69 45 78 47 93 C50 108 43 118 32 118 C18 118 16 107 17 95 C18 77 20 65 15 47 Z';

export function bodyGraphic(labels, selected, partName, view) {
  const soles = ['L','R'].map((side,i) => {
    const key = `sole-${side}`;
    const transform=i?'translate(69 0) scale(-1 1)':'';
    return `<figure><svg viewBox="8 0 54 120" aria-label="${labels[i+4]}">${emitZone(key,solePath,partName,selected,transform)}
    <g transform="${transform}"><path class="contour" d="${solePath}"/><path class="contour seam" d="M13 39 Q38 23 58 40 M17 93 Q32 84 47 93"/></g></svg><figcaption>${button(labels[i+4],'body-part',{value:key,pressed:selected.has(key)})}</figcaption></figure>`;
  }).join('');
  return `<div class="anatomy" data-body-view="${view}"><div class="silhouettes">${view!=='back'?torso(false,labels[0],labels[2],selected,partName):''}${view!=='front'?torso(true,labels[1],labels[3],selected,partName):''}</div><div class="soles">${soles}</div></div>`;
}
