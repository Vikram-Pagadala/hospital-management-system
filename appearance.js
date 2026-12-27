(() => {
  const key='apple-appearance-v1';
  const media=matchMedia('(prefers-color-scheme: dark)');
  const valid=v=>['light','dark','system'].includes(v)?v:'system';
  let value='system'; try{value=valid(localStorage.getItem(key))}catch{}
  function apply(){document.documentElement.dataset.theme=value==='system'?(media.matches?'dark':'light'):value;document.documentElement.style.colorScheme=document.documentElement.dataset.theme}
  apply();media.addEventListener('change',apply);
  window.workspaceAppearance={get value(){return value},set(v){value=valid(v);try{localStorage.setItem(key,value)}catch{}apply()}};
})();
