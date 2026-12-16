const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const nav = one('nav');
const menu = one('.menu');
const caret = one('.caret');
const submenu = one('#service-links');

function showServices(open) {
  caret.setAttribute('aria-expanded',String(open));
  submenu.hidden = !open;
}
function showMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open',open);
  if (!open) showServices(false);
}
menu.onclick = event => {
  const open = !nav.classList.contains('open');
  showMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
};
caret.onclick = () => showServices(submenu.hidden);
document.addEventListener('click',event=>{
  if (!event.target.closest('.nav-group')) showServices(false);
  if (event.target.closest('a') || !event.target.closest('header')) showMenu(false);
});
document.addEventListener('focusin',event=>{
  if (!event.target.closest('header')) showMenu(false);
  if (!event.target.closest('.nav-group')) showServices(false);
});
document.addEventListener('keydown',event=>{
  if (event.key !== 'Escape') return;
  if (!submenu.hidden) {
    showServices(false);
    caret.focus();
  } else if(nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:925px)').addEventListener('change',()=>showMenu(false));
function revealService() {
  const service = document.getElementById(location.hash.slice(1));
  if (service && service.matches('.service-list details')) {
    service.open = true;
    service.scrollIntoView({block:'start'});
  }
}
all('#service-links a').forEach(link=>link.addEventListener('click',()=>{
  const target = document.getElementById(link.hash.slice(1));
  if (target) target.open = true;
}));
window.addEventListener('hashchange',revealService);
revealService();

const photo=one('.photo img');
const navAnchors=all('nav a[href^="#"]').filter(a=>!a.closest('#service-links'));
const sections=all('main section[id]');
let lastActive='home';
let queued=false;
function updateScroll(){
  queued=false;
  const rect=photo?.parentElement.getBoundingClientRect();
  if(rect && !quiet.matches && rect.top<innerHeight && rect.bottom>0){
    const shift=(innerHeight/2-(rect.top+rect.height/2))/(innerHeight+rect.height);
    photo.style.setProperty('--scroll',shift*10+'%');
  }
  if (!navAnchors.length) return;
  let active='home';
  for(const section of sections){
    if(section.getBoundingClientRect().top<=innerHeight*.34) active=section.id;
  }
  if(lastActive!==active) {
    lastActive=active;
    for(const a of navAnchors){
      if(a.hash==='#'+active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
}
window.addEventListener('scroll',()=>{
  if(!queued) requestAnimationFrame(updateScroll);
  queued=true;
},{passive:true});
updateScroll();
if('IntersectionObserver' in window && !quiet.matches){
  const entrance=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting) continue;
      entrance.unobserve(entry.target);
      if(!quiet.matches && entry.boundingClientRect.top>0){
        entry.target.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:580,easing:'cubic-bezier(.2,.7,.3,1)'});
      }
    }
  },{threshold:.06});
  all('.service-list details,.explorer,.about .photo,.faqs,form,.purpose article,.product-card,.story,.channels>*,.portfolio').forEach(el=>entrance.observe(el));
}

const onCompanySite = location.origin === 'https://vasmigroup.com';
const model = one('.object img');
if (model && matchMedia('(pointer:fine)').matches) {
  const stage = model.parentElement;
  stage.addEventListener('pointermove', event => {
    if (quiet.matches) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX-rect.left)/rect.width - .5;
    const y = (event.clientY-rect.top)/rect.height - .5;
    model.style.transform = 'perspective(950px) rotateY('+x*23+'deg) rotateX('+(-y*18)+'deg) rotateZ('+x*14+'deg)';
  });
  stage.addEventListener('pointerleave', () => model.style.transform = '');
}
