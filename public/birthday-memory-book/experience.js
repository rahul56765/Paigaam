'use strict';
(() => {
  const opening=document.getElementById('opening'), book=document.getElementById('memory-book'), button=document.getElementById('open-book');
  if(!opening||!book||!button)return;
  function open(){
    if(button.disabled)return;
    button.disabled=true;button.setAttribute('aria-expanded','true');opening.classList.add('is-opening');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(()=>{opening.hidden=true;book.hidden=false;window.scrollTo(0,0);book.querySelector('#book')?.focus({preventScroll:true});},reduced?0:620);
  }
  button.addEventListener('click',open);
})();