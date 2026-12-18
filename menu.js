const toggle = document.querySelector('button');
function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Закрыть' : 'Меню';
}
document.addEventListener('click', event => {
  menu(event.target === toggle && toggle.getAttribute('aria-expanded') === 'false');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) menu(false);
});


const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const reveal = new Map();
for (const list of document.querySelectorAll('.tabs')) {
  const tabs = [...list.children];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  list.setAttribute('role','tablist');
  function activate(index) {
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(index===i));
      tab.tabIndex = index===i ? 0 : -1;
      panels[i].hidden = index!==i;
    });
  }
  tabs.forEach((tab,i)=>{
    const panel = panels[i];
    tab.id = 'tab-'+panel.id;
    tab.setAttribute('role','tab');
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    panel.tabIndex = 0;
    reveal.set(panel,()=>activate(i));
    tab.onclick = ()=>{
      if (panel.hidden) {
        activate(i);
        const first=panel.querySelector('.achievement:not([hidden])');
        if (first) first.open=true;
      }
    };
    tab.onkeydown = event=>{
      const available = tabs.filter(t=>!t.disabled);
      const pos = available.indexOf(tab);
      const next = {Home:0,End:available.length-1,ArrowRight:pos+1,ArrowDown:pos+1,ArrowLeft:pos-1,ArrowUp:pos-1}[event.key];
      if(next===undefined) return;
      event.preventDefault();
      const chosen=available[(next+available.length)%available.length];
      chosen.click();
      chosen.focus();
    };
  });
  activate(0);
  list.hidden=false;
}
const filter = document.querySelector('.skill-filter');
const choices = [...filter.querySelectorAll('[data-skill]')];
const companies = [...document.querySelectorAll('.company')];
const cases = [...document.querySelectorAll('.achievement')];
const reset = filter.querySelector('.reset');

const trigger = filter.querySelector('.trigger');
const dropdown = document.getElementById('skill-panel');
const chips = filter.querySelector('.chips');

function toggleFilter(open) {
  dropdown.hidden = !open;
  trigger.setAttribute('aria-expanded',String(open));
  if (!open) trigger.focus({preventScroll:true});
}
trigger.onclick = ()=>toggleFilter(dropdown.hidden);
filter.querySelector('.close-filter').onclick = filter.querySelector('.done').onclick = ()=>toggleFilter(false);
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !dropdown.hidden) toggleFilter(false);
});
document.addEventListener('click',event=>{
  if (!dropdown.hidden && !event.target.closest('.selector')) toggleFilter(false);
});

function filterCases() {
  const selected = choices.filter(input=>input.checked);
  const skills = new Set(selected.map(input=>input.dataset.skill));
  for (const item of cases) {
    const badges = [...item.querySelectorAll('.badge')];
    for (const badge of badges) badge.classList.toggle('match',skills.has(badge.textContent));
    item.hidden = skills.size>0 && !item.querySelector('.match');
  }
  const matches = companies.filter(company=>{
    const found = !!company.querySelector('.achievement:not([hidden])');
    document.getElementById('tab-'+company.id).disabled = !found;
    return found;
  });
  const active = matches.find(company=>!company.hidden) || matches[0];
  if (active?.hidden) {
    reveal.get(active)();
    active.querySelector('.achievement:not([hidden])').open=true;
  }
  if (!active) companies.forEach(company=>{company.hidden=true;});
  const count = cases.filter(item=>!item.hidden).length;
  const noun = count===1 ? 'кейс' : count>=2 && count<=4 ? 'кейса' : 'кейсов';
  filter.querySelector('[role=status]').textContent = !skills.size ? '' :
    count ? 'Найдено '+count+' '+noun : 'Нет совпадений. Сбросьте фильтр.';
  trigger.querySelector('span').textContent = skills.size ? 'Навыки ('+skills.size+')' : 'Все навыки';
  reset.disabled = !skills.size;
  chips.replaceChildren(...selected.map(input=>{
    const chip=document.createElement('button');
    chip.textContent=input.dataset.skill+' ×';
    chip.setAttribute('aria-label','Удалить навык '+input.dataset.skill);
    chip.onclick=()=>{
      input.checked=false;
      filterCases();
      trigger.focus({preventScroll:true});
    };
    return chip;
  }));
}
function resetFilter() {
  for (const input of choices) input.checked=false;
  filterCases();
}
choices.forEach(input=>input.onchange=filterCases);
reset.onclick=()=>{resetFilter();choices[0].focus({preventScroll:true});};
filter.hidden=false;
filterCases();

for (const image of document.querySelectorAll('.logo img')) {
  const fallback=()=>image.replaceWith(image.alt);
  if (image.complete && !image.naturalWidth) fallback();
  else image.addEventListener('error',fallback);
}

function showCase() {
  const target = document.getElementById(location.hash.slice(1));
  const panel = target?.closest('[role=tabpanel]');
  if (!panel) return;
  if (target.hidden || document.getElementById('tab-'+panel.id).disabled) resetFilter();
  if (!dropdown.hidden) toggleFilter(false);
  reveal.get(panel)();
  if (target.matches('details')) target.open=true;
  target.scrollIntoView({behavior:'instant'});
}
window.addEventListener('hashchange', showCase);

const compactLab = matchMedia('(max-width:760px)');
const shortLabels = ['Delivery','Аналитика','Личные проекты'];
for (const [index,project] of document.querySelectorAll('.project').entries()) {
  const tab = document.getElementById('tab-'+project.id);
  const title = document.createElement('h3');
  title.className = 'lab-title';
  title.textContent = tab.textContent;
  project.prepend(title);
  const buttons = [...project.querySelectorAll('.nodes button')];
  if (!buttons.length) continue;
  const note = project.querySelector('.explanation');
  let current = buttons[0];
  function layout() {
    tab.textContent = compactLab.matches ? shortLabels[index] || title.textContent : title.textContent;
    title.hidden = !compactLab.matches;
    buttons.forEach((button,i)=>{
      const text = button.nextElementSibling;
      text.id = project.id+'-detail-'+i;
      button.removeAttribute(compactLab.matches ? 'aria-pressed' : 'aria-expanded');
      if (compactLab.matches) button.setAttribute('aria-controls',text.id);
      else button.removeAttribute('aria-controls');
    });
    select(current);
  }
  function select(button, toggle=false) {
    const collapse = compactLab.matches && toggle && button.getAttribute('aria-expanded')==='true';
    current = button;
    for (const other of button.closest('.nodes').querySelectorAll('button')) {
      other.setAttribute(compactLab.matches ? 'aria-expanded' : 'aria-pressed',String(!collapse && other===button));
    }
    project.querySelectorAll('.example').forEach((example,i)=>{
      example.hidden = i !== Number(button===buttons.at(-1));
    });
    note.previousElementSibling.textContent = button.textContent;
    note.textContent = button.nextElementSibling.textContent;
    if (motion.matches) note.animate([{opacity:.3},{opacity:1}], {duration:300});
  }
  for (const button of buttons) {
    button.addEventListener('click',()=>select(button,true));
    button.addEventListener('keydown',event=>{
      const delta = {ArrowRight:1,ArrowDown:1,ArrowUp:-1,ArrowLeft:-1}[event.key];
      if (!delta) return;
      event.preventDefault();
      const next = buttons[(buttons.indexOf(button)+delta+buttons.length)%buttons.length];
      next.focus();
      select(next);
    });
  }
  compactLab.addEventListener('change',layout);
  layout();
  project.classList.add('ready');
}

if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arrive');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('#about .split>*,.skills article,.community figure,.gallery figure,#contact h2').forEach(el=>{
    const index = [...el.parentElement.children].indexOf(el);
    el.style.setProperty('--delay', ((index + Number(el.matches('.achievement')))*90)+'ms');
    observer.observe(el);
  });
}

const viewer = document.querySelector('.viewer');
if (viewer?.showModal) {
  const links = [...document.querySelectorAll('#life figure a')];
  const image = viewer.querySelector('img');
  const [previous,next,close] = viewer.querySelectorAll('button');
  let current = 0;
  function showPhoto(index) {
    current = (index + links.length) % links.length;
    image.src = links[current].href;
    image.alt = links[current].querySelector('img').alt;
    viewer.querySelector('span').textContent = (current+1)+' / '+links.length;
    if (motion.matches) image.animate([{opacity:.4},{opacity:1}],{duration:280});
  }
  links.forEach((link,i)=>link.addEventListener('click',event=>{
    if(event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    showPhoto(i);
    viewer.showModal();
  }));
  previous.onclick = () => showPhoto(current-1);
  next.onclick = () => showPhoto(current+1);
  close.onclick = () => viewer.close();
  viewer.addEventListener('click',event=>{if(event.target===viewer) viewer.close();});
  viewer.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight') next.click();
    if(event.key==='ArrowLeft') previous.click();
  });
}
showCase();
