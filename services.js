// The hero gently follows the page while the pointer controls its tilt.
const sculpture = one('.inner-hero .object');
let waiting = false;
function lift() {
  waiting = false;
  const y = quiet.matches ? 0 : Math.min(window.scrollY * .08, 38);
  sculpture.style.setProperty('--lift', y + 'px');
}
window.addEventListener('scroll', () => {
  if (!waiting) requestAnimationFrame(lift);
  waiting = true;
}, {passive:true});
quiet.addEventListener('change', lift);
lift();

const strip = one('#portfolio');
if (strip) {
  const viewer = one('#viewer');
  const samples = all('.sample');
  const previous = one('.offer-head .prev');
  const next = one('.offer-head .next');
  const large = one('.large-art');
  let current = 0;
  function updateArrows(){
    previous.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }
  function advance(direction) {
    const step = samples[1].offsetLeft - samples[0].offsetLeft;
    strip.scrollBy({left: step * direction, behavior:quiet.matches ? 'instant' : 'smooth'});
  }
  previous.onclick = () => advance(-1);
  next.onclick = () => advance(1);
  strip.addEventListener('scroll', updateArrows, {passive:true});
  window.addEventListener('resize', updateArrows);
  updateArrows();

  function preview(index){
    current = (index + samples.length) % samples.length;
    const source = samples[current];
    const frame = source.querySelector('.print').cloneNode(true);
    const img = frame.querySelector('img');
    img.loading = 'eager';
    const ratio = frame.style.aspectRatio.split('/').map(Number);
    const proportion = ratio[0] / ratio[1];
    large.style.setProperty('--mat',source.style.getPropertyValue('--mat'));
    large.style.setProperty('--view-height-limit', Math.min(1,proportion) * 56 + 'dvh');
    large.style.setProperty('--view-width', 'min(' + 480*proportion + 'px,' + 74*proportion + 'vw)');
    large.replaceChildren(frame);
    one('#art-title').textContent = source.nextElementSibling.textContent;
    one('#counter').textContent = (current+1) + ' of ' + samples.length;
    if (!viewer.open) viewer.showModal();
    if (!quiet.matches) frame.animate([{opacity:.25,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:250});
  }
  samples.forEach((sample,i)=>sample.addEventListener('click',()=>preview(i)));
  one('#viewer .prev').onclick = () => preview(current-1);
  one('#viewer .next').onclick = () => preview(current+1);
  one('.dismiss').onclick = () => viewer.close();
  viewer.addEventListener('click',e=>{ if (e.target===viewer) viewer.close(); });
  viewer.addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft') preview(current-1);
    if (e.key==='ArrowRight') preview(current+1);
  });
}
