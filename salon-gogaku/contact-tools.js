import {button,empty,esc,icon,subhead} from './ui.js';

const emptyPocket='登録済みのフレーズはありません。';
const addPocket=()=>button('フレーズを追加','go',{value:'pocket-add',symbol:'plus',className:'primary'});

function pocketList(rows,lang,editing=false){
  return `<ol class="pocket-list">${rows.map((phrase,index)=>{
    const translation=phrase[lang];
    return `<li class="pocket-item">
      <button type="button" class="pocket-phrase" data-action="pocket-play" data-value="${esc(phrase.key)}" >
        <span><strong lang="${lang}">${esc(translation||'この言語の翻訳は未登録です')}</strong><small lang="ja">${esc(phrase.ja)}</small></span>
        ${translation?icon('sound'):''}
      </button>
      ${editing?`<div class="actions pocket-controls">
        ${button('上へ','pocket-up',{value:phrase.key,title:`${phrase.ja}を上へ`,disabled:index===0})}
        ${button('下へ','pocket-down',{value:phrase.key,title:`${phrase.ja}を下へ`,disabled:index===rows.length-1})}
        ${button('解除','pocket-remove',{value:phrase.key,title:`${phrase.ja}をポケットから解除`})}
      </div>`:''}
    </li>`;
  }).join('')}</ol>`;
}
export function pocketSection(rows,lang){
  return `<section class="panel pocket-panel stack" aria-labelledby="pocket-heading">
    <div class="section-head"><h2 id="pocket-heading">フレーズポケット</h2>
      ${rows.length?button('すべて見る','go',{value:'pocket',className:'quiet'}):''}</div>
    ${rows.length?pocketList(rows.slice(0,2),lang):`<div>${addPocket()}</div>`}
  </section>`;
}
export function pocketEditor(rows,lang){
  return subhead('フレーズポケット')+`<section class="panel stack">
    ${rows.length?pocketList(rows,lang,true):`<p>${emptyPocket}</p>`}
    <div class="actions">${addPocket()}${button('お気に入り','go',{value:'favorites',symbol:'star'})}</div>
  </section>`;
}
export function pocketPicker(query,rows,saved){
  return subhead('ポケットに追加','pocket')+`<section class="panel stack">
    <label class="search">${icon('search')}<input id="pocket-search" type="search" placeholder="日本語でフレーズを検索"
      value="${esc(query)}" aria-label="日本語でフレーズを検索" autocomplete="off"></label>
    <div id="pocket-options">${pocketOptions(rows,saved)}</div>
  </section>`;
}
export function pocketOptions(rows,saved){
  return rows.length?`<div class="list">${rows.map(phrase=>button((saved.includes(phrase.key)?'登録済み　':'')+phrase.ja,
    'pocket-add',{value:phrase.key,className:'pocket-add-row',disabled:saved.includes(phrase.key)})).join('')}</div>`
    :empty('該当するフレーズがありません。');
}

export const gestureText={
  ja:'施術中、力加減のご希望がありましたら、手のジェスチャーでお知らせください。痛みや不快感がある場合は、すぐにお知らせください。',
  en:"If you'd like more or less pressure during the massage, please let me know with a hand gesture. If you feel any pain or discomfort, please let me know right away.",
  zh:'按摩时，如果您希望力度重一点或轻一点，请用手势告诉我。如果觉得疼或不舒服，请马上告诉我。',
  hi:'अगर मालिश के दौरान आप दबाव बढ़ाना या कम करना चाहें, तो कृपया हाथ के इशारे से बताइए। अगर दर्द या असहजता महसूस हो, तो तुरंत बताइए।',
  ko:'마사지 중에 압을 더 세게 하거나 약하게 하고 싶으시면 손짓으로 알려 주세요. 통증이 있거나 불편하시면 바로 말씀해 주세요.',
};
export const gestures=[
  {symbol:'☝️',ja:'もう少し強く',en:'Stronger',zh:'请再用力一点',ko:'조금 더 세게',hi:'थोड़ा ज़्यादा दबाव'},
  {symbol:'👇',ja:'もう少し弱く',en:'Softer',zh:'请轻一点',ko:'조금 더 약하게',hi:'थोड़ा कम दबाव'},
  {symbol:'👌',ja:'ちょうどいい',en:'Just right',zh:'力度正好',ko:'딱 좋아요',hi:'दबाव ठीक है'},
  {symbol:'✋',ja:'止めてください',en:'Please stop',zh:'请停下',ko:'멈춰 주세요',hi:'कृपया रुक जाइए'},
];
const gestureTitle={en:'Pressure gestures',zh:'力度手势',ko:'마사지 압 손짓 안내',hi:'दबाव बताने के लिए हाथ के इशारे'};

export function gestureLink(){
  return button('ジェスチャー案内','gesture-open',{symbol:'pressure',className:'gesture-link'});
}
export function gestureScreen(lang){
  return `<div class="subhead">${button('戻る','gesture-back',{className:'back'})}<h2>ジェスチャー案内</h2></div>
    <section class="panel stack gesture-panel">
      <h3 lang="${lang}">${gestureTitle[lang]}</h3>
      <p class="gesture-intro" lang="${lang}">${esc(gestureText[lang])}</p>
      <small lang="ja">${gestureText.ja}</small>
      <div>${button('案内を読み上げ','speak',{value:gestureText[lang],symbol:'sound',className:'primary'})}</div>
      <div class="gesture-grid">${gestures.map(item=>`<button type="button" class="gesture-card" data-action="speak" data-value="${esc(item[lang])}">
        <span aria-hidden="true" class="gesture-symbol">${item.symbol}</span>
        <strong lang="${lang}">${esc(item[lang])}</strong><small lang="ja">${item.ja}</small>
      </button>`).join('')}</div>
      <small>施術前に、画面を見せながら合図の意味をお客様とご確認ください。</small>
    </section>`;
}
