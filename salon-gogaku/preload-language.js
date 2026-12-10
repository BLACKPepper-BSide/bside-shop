// Start the selected dictionary request alongside the application module graph.
let language='en';
try{
  const saved=JSON.parse(localStorage.getItem('bside-salon-phrases-v1')??'null');
  const allowed=['en','zh','ko','hi'];
  const visible=Array.isArray(saved?.languageSettings?.visible)?saved.languageSettings.visible.filter(id=>allowed.includes(id)):['en','zh','ko'];
  if(visible.includes(saved?.language))language=saved.language;
  else if(visible.length)language=visible[0];
}catch{}
const preload=document.createElement('link');
preload.rel='modulepreload';
preload.href=`./phrases-${language}.js${language==='hi'?'?v=15-hi-qa':''}`;
document.head.append(preload);
