export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const paths={
  chat:'M4 5h16v11H9l-5 4Z M8 10h8 M8 13h5',
  home:'m3 10 9-7 9 7v10H3z M9 20v-6h6v6',
  book:'M12 5v15 M12 6C9 3 5 3 2 5v13c4-2 7-1 10 2 3-3 6-4 10-2V5c-3-2-7-2-10 1Z',
  quiz:'M5 4h14v16H5z M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4 M12 16h.01',
  star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  pocket:'M4 5h16v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z M4 9h16 M10 13h4',
  gear:'M4 6h16 M4 12h16 M4 18h16 M8 4v4 M15 10v4 M10 16v4',
  plus:'M12 5v14 M5 12h14',
  sound:'M3 9h4l5-4v14l-5-4H3Z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',
  search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z M15.5 15.5 21 21',
  pressure:'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M15 9v6 M10 15v6',
  pain:'M3 12h5l3-7 3 14 3-7h4',
  body:'M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M3 9h18 M12 8v6 M12 14l-4 7 M12 14l4 7',
  posture:'M3 19h18 M5 18v-7h14v7 M7 11V8h5v3',
  screen:'M3 5h18v14H3Z M8 9h8 M8 13h6',
  numbers:'M9 3 7 21 M17 3l-2 18 M4 9h16 M3 15h16',
  resume:'M3 12a9 9 0 1 1 3 7 M3 6v6h6 M12 7v5l3 2',
};
export const icon=name=>paths[name]?`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`:'';
export function button(label,action,opts={}){
  const {value='',className='',symbol='',pressed,disabled=false,title=''}=opts;
  return `<button type="button" data-action="${action}" data-value="${esc(value)}" class="${className}" ${pressed!==undefined?`aria-pressed="${pressed}"`:''} ${disabled?'disabled':''} ${title?`aria-label="${esc(title)}" title="${esc(title)}"`:''}>${icon(symbol)}${esc(label)}</button>`;
}
export const field=(title,name,value='',type='text',attr='')=>`<label class="field"><span>${title}</span><input name="${name}" type="${type}" value="${esc(value)}" ${attr}></label>`;
export const textarea=(title,name,value='',attr='')=>`<label class="field"><span>${title}</span><textarea name="${name}" ${attr}>${esc(value)}</textarea></label>`;
export const checkbox=(title,name,checked)=>`<label class="check"><input type="checkbox" name="${name}" ${checked?'checked':''}> ${title}</label>`;
export const select=(title,name,choices,selected,attr='')=>`<label class="field"><span>${title}</span><select name="${name}" ${attr}>${choices.map(([id,label])=>`<option value="${esc(id)}" ${String(id)===String(selected)?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`;
export const ad=()=>'<aside class="ad" aria-label="広告枠"><span class="ad-placeholder">広告枠</span></aside>';
export const empty=msg=>`<div class="empty">${esc(msg)}</div>`;
export const subhead=(title,back='home')=>`<div class="subhead">${button('戻る','go',{value:back,className:'back'})}<h2>${title}</h2></div>`;
