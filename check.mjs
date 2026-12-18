import {pathToFileURL} from 'node:url';
import {mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tab] = await (await fetch('http://127.0.0.1:'+process.argv[2]+'/json/list')).json();
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(resolve=>socket.onopen=resolve);
let id=0;
const pending=new Map();
socket.onmessage=e=>{
  const msg=JSON.parse(e.data);
  if(msg.error || msg.method==='Runtime.exceptionThrown') throw Error(e.data);
  pending.get(msg.id)?.(msg.result); pending.delete(msg.id);
};
function call(method,params={}){
  return new Promise(resolve=>{
    pending.set(++id,resolve);
    socket.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression){
  return (await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
}
await call('Page.enable');
await call('Runtime.enable');
for(const file of readdirSync('.').filter(x=>x === 'index.html')){
  const loaded=new Promise(resolve=>socket.addEventListener('message',function onLoad(e){
    if(JSON.parse(e.data).method==='Page.loadEventFired'){socket.removeEventListener('message',onLoad);resolve();}
  }));
  await call('Page.navigate',{url:pathToFileURL('./'+file).href});
  await loaded;
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate('document.getAnimations().forEach(a=>a.finish())');
  for(const width of [320,375,768,1024,1440]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    assert.equal(await evaluate('document.documentElement.scrollWidth'),width,file+' '+width);
    if(file==='index.html'){
      assert(await evaluate(`(() => {
        if(document.querySelector('.design,#appearance')) return false;
        if(!getComputedStyle(document.querySelector('h1')).fontFamily.includes('Georgia') ||
           !getComputedStyle(document.body).fontFamily.includes('Arial')) return false;
        const photo = document.querySelector('.hero img');
        if(photo.naturalWidth!==1001 || photo.naturalHeight!==1280 ||
          getComputedStyle(photo).clipPath==='none') return false;
        const intro=document.querySelector('.intro').getBoundingClientRect();
        const rect=photo.getBoundingClientRect();
        if(innerWidth<=760 ? rect.top<intro.bottom : rect.left<intro.right) return false;
        if(document.querySelector('.story a') || document.getAnimations().length) return false;
        if(document.querySelectorAll('.stats div').length!==4 ||
          !document.querySelector('.hero small').textContent.includes('SENIOR / LEAD') ||
          !document.title.includes('SENIOR / LEAD') ||
          !document.querySelector('[property="og:title"]').content.includes('SENIOR / LEAD')) return false;
        for(const entry of document.querySelectorAll('.skills details')){
          const summary=entry.querySelector('summary');
          if(summary.innerText.trim()!=='Подробнее') return false;
          summary.click();
          if(!entry.open || summary.innerText.trim()!=='Свернуть' || !entry.querySelector('li').offsetHeight) return false;
          summary.click();
        }
        const filter=document.querySelector('.skill-filter');
        const tabs=[...document.querySelectorAll('#cases [role=tab]')];
        if(tabs.map(t=>t.textContent).join()!=='Т-Банк,ЦУМ,Ozon,Билайн' || tabs.some(t=>t.children.length)) return false;
        const trigger=filter.querySelector('.trigger');
        const panel=filter.querySelector('#skill-panel');
        const reset=filter.querySelector('.reset');
        if(!panel.hidden || !reset.disabled || trigger.innerText.trim()!=='Все навыки') return false;
        trigger.click();
        if(panel.hidden || panel.getBoundingClientRect().right>innerWidth) return false;
        for(const choice of filter.querySelectorAll('[data-skill]')){
          choice.click();
          const enabled=[...document.querySelectorAll('.achievement:not([hidden])')];
          if (!enabled.length || !enabled.every(item=>item.querySelector('.match').textContent===choice.dataset.skill)) return false;
          if (!filter.querySelector('[role=status]').textContent.includes(String(enabled.length))) return false;
          if(document.documentElement.scrollWidth>innerWidth || panel.hidden) return false;
          choice.click();
        }
        filter.querySelector('[data-skill="Антифрод"]').click();
        filter.querySelector('[data-skill="Мобильная коммерция"]').click();
        if(tabs.filter(tab=>!tab.disabled).length!==2 || document.querySelectorAll('.achievement:not([hidden])').length!==3) return false;
        if(!trigger.textContent.includes('Навыки (2)') || filter.querySelectorAll('.chips button').length!==2) return false;
        if(![...document.querySelectorAll('.badge.match')].every(b=>getComputedStyle(b).backgroundColor===getComputedStyle(trigger).backgroundColor)) return false;
        filter.querySelector('.done').click();
        if(!panel.hidden || document.activeElement!==trigger) return false;
        filter.querySelector('.chips button').click();
        if(document.querySelectorAll('.achievement:not([hidden])').length!==2) return false;
        trigger.click();
        reset.click();
        document.querySelector('h1').click();
        if(!panel.hidden || tabs.some(t=>t.disabled)||document.querySelectorAll('.achievement:not([hidden])').length!==7) return false;
        const resume=document.querySelector('#contact a[download]');
        if(!resume || resume.type!=='application/pdf' || resume.offsetHeight<44 || resume.getBoundingClientRect().right>innerWidth) return false;
        if(![...document.querySelectorAll('#contact a:not([download])')].every(a=>a.target==='_blank' && a.rel==='noopener noreferrer' && a.querySelectorAll('svg').length===2 && a.offsetHeight>=44)) return false;
        const photos=document.querySelectorAll('#life figure a');
        if(photos.length!==5) return false;
        photos[0].click();
        const viewer=document.querySelector('.viewer');
        viewer.querySelectorAll('button')[1].click();
        if(!viewer.open || viewer.querySelector('img').src!==photos[1].href) return false;
        viewer.close();
        const companies = [...document.querySelectorAll('.company')];
        return companies.length === 4 && companies.every((card,i) => {
          document.querySelectorAll('#cases [role=tab]')[i].click();
          if(!card.querySelector('.identity img')?.naturalWidth || !card.querySelector('.identity small')) return false;
          if(!card.querySelector('.achievement').open) return false;
          if(card.hidden || document.querySelectorAll('.company:not([hidden])').length!==1) return false;
          const cases = [...card.querySelectorAll('.achievement')];
          if (cases.length !== [3,2,1,1][i]) return false;
          return cases.every(item=>{
            item.open=false;
            if(item.open || !item.querySelector('.result').offsetHeight) return false;
            item.querySelector('summary').click();
            const ok = item.open && item.querySelector('.story').offsetHeight>0 &&
              document.documentElement.scrollWidth===innerWidth;
            item.querySelector('summary').click();
            return ok;
          });
        });
      })()`), 'Company layout and results at '+width);
      assert(await evaluate(`[...document.querySelectorAll('.nodes button')].every(b=>{
        document.querySelector('[aria-controls="'+b.closest('.project').id+'"]').click();
        if(!b.offsetWidth || document.documentElement.scrollWidth>innerWidth) return false;
        if(innerWidth<=760){
          const tabs=[...document.querySelectorAll('#lab [role=tab]')];
          if(tabs.map(t=>t.textContent).join('|')!=='Delivery|Аналитика|Личные проекты') return false;
          if(tabs.some(t=>t.offsetTop!==tabs[0].offsetTop || t.scrollWidth>t.clientWidth || t.offsetHeight>44)) return false;
          if(b.ariaExpanded==='true') b.click();
          b.click();
          if(!b.nextElementSibling.offsetHeight || b.closest('.nodes').querySelectorAll('[aria-expanded=true]').length!==1) return false;
          b.click();
          if(b.nextElementSibling.offsetHeight) return false;
          b.click();
          return b.ariaExpanded==='true' && !b.closest('.project').querySelector('.preview').offsetHeight;
        }
        b.click();
        return b.ariaPressed==='true' && b.closest('.project').querySelector('.explanation').textContent===b.nextElementSibling.textContent;
      }) && document.querySelectorAll('.nodes button').length===12`));
      assert(await evaluate(`(() => {
        const courses=document.querySelector('#life details');
        if(courses.open) return false;
        courses.querySelector('summary').click();
        const ok=courses.open && courses.querySelector('li').offsetHeight && document.documentElement.scrollWidth<=innerWidth;
        courses.querySelector('summary').click();
        return !!ok && !courses.open;
      })()`));
      await evaluate("document.querySelector('.education summary').focus()");
      for(const type of ['keyDown','keyUp']){
        await call('Input.dispatchKeyEvent',{type,text:type==='keyDown'?String.fromCharCode(13):'',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      }
      assert(await evaluate("document.querySelector('.education details').open"));
      await evaluate("document.querySelector('.education details').open=false");
      await evaluate("document.querySelector('.trigger').click();document.querySelector('.options input').focus()");
      await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
      assert(await evaluate("document.activeElement===document.querySelector('.trigger') && document.querySelector('#skill-panel').hidden"));
      if(width<960){
        await evaluate('toggle.focus();toggle.click()');
        assert(await evaluate('document.querySelector("nav").offsetHeight>0'));
        await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
        assert(await evaluate('document.activeElement===toggle && !document.querySelector("nav").offsetHeight'));
      }
      if(width===1440 || width===375){
        await evaluate(`(async()=>{
          document.querySelectorAll('.tabs').forEach(t=>t.firstElementChild.click());
          document.querySelector('.nodes button').click();
          document.querySelector('.achievement').open=true;
          document.activeElement.blur();
          window.scrollTo(0,0);
          await Promise.all([...document.images].filter(i=>i.src).map(i=>{i.loading='eager';return i.decode()}));
        })()`);
        assert(await evaluate("[...document.querySelectorAll('#life figure img')].every(i=>i.naturalWidth>0)"));
        for(const [name,selector] of [['site','body'],['life','#life'],['education-closed','.education'],['education-open','.education'],['cover','header'],['expertise','#about'],['cases','#cases'],['filter','#cases'],['lab','#lab'],['analytics','#lab'],['contacts','#contact']]){
          if(name==='expertise') await evaluate("document.querySelector('.skills details').open=true");
          if(name==='cases') await evaluate("document.querySelector('.skills details').open=false;document.querySelector('[data-skill=Антифрод]').click();document.querySelector('#tbank-economics').open=true");
          if(name==='filter') await evaluate("document.querySelector('.trigger').click();document.querySelector('[data-skill=Монетизация]').click()");
          if(name==='analytics') await evaluate("document.querySelector('[aria-controls=analytics-agent]').click();document.querySelectorAll('#analytics-agent .nodes button')[1].click()");
          if(name==='education-open') await evaluate("document.querySelector('.education details').open=true");
          const clip=await evaluate(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();
            return {x:0,y:r.top+scrollY,width:innerWidth,height:'${name}'==='cover'?900:Math.ceil(r.height),scale:1}})()`);
          if(selector==='.education'){clip.y-=28;clip.height+=56}
          const shot=await call('Page.captureScreenshot',{format:'jpeg',quality:90,captureBeyondViewport:true,clip});
          if(name==='education-open') await evaluate("document.querySelector('.education details').open=false");
          mkdirSync('screenshots',{recursive:true});
          writeFileSync('screenshots/'+name+'-'+width+'.jpg',Buffer.from(shot.data,'base64'));
        }
        await evaluate("document.querySelectorAll('.achievement').forEach(e=>e.open=false);resetFilter();document.querySelector('#cases [role=tab]').click();document.querySelectorAll('.achievement').forEach(e=>e.open=false)");
      }
    }
  }
  await evaluate("document.querySelector('#cases [role=tab]').focus()");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown'});
  assert(await evaluate("document.activeElement===document.querySelectorAll('#cases [role=tab]')[1]"));
  await evaluate("document.querySelector('[data-skill=Антифрод]').click();document.querySelector('#cases [role=tab]').focus()");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp'});
  assert(await evaluate("document.activeElement===document.querySelectorAll('#cases [role=tab]')[1]"));
  await evaluate("resetFilter();document.querySelector('[data-skill=Монетизация]').click();location.hash='#tsum-antifraud'");
  await new Promise(resolve=>setTimeout(resolve,100));
  assert(await evaluate("document.querySelector('#tsum-antifraud').open && document.querySelector('#tsum-antifraud').offsetWidth && document.querySelector('.reset').disabled"));
  for(const id of await evaluate("[...document.querySelectorAll('nav a,.achievement')].map(a=>a.hash||'#'+a.id)")){
    await evaluate('location.hash='+JSON.stringify(id));
    await new Promise(resolve=>setTimeout(resolve,60));
    assert(await evaluate("location.hash==='"+id+"' && (!document.querySelector(':target').matches('details') || (document.querySelector(':target').open && document.querySelector(':target').offsetWidth>0))"),id);
  }
  await evaluate("document.querySelector('#lab [role=tab]').click();document.querySelector('.nodes button').focus()");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'});
  assert(await evaluate("document.activeElement===document.querySelectorAll('.nodes button')[1]"));
  await call('Emulation.setEmulatedMedia',{features:[]});
  await evaluate("document.querySelector('details').open=false");
  await new Promise(resolve=>setTimeout(resolve,400));
  await evaluate("document.querySelector('summary').click()");
  await new Promise(resolve=>setTimeout(resolve,400));
  assert(await evaluate("document.querySelector('details').open && document.querySelector('details li').offsetHeight>0"));
  const url=pathToFileURL('./'+file).href;
  await call('Page.navigate',{url:'about:blank'});
  await call('Page.navigate',{url:url+'#ozon-support'});
  await new Promise(resolve=>setTimeout(resolve,750));
  assert(await evaluate("document.querySelector('#ozon-support').open"));
  await call('Emulation.setDeviceMetricsOverride',{width:375,height:900,deviceScaleFactor:1,mobile:false});
  await call('Emulation.setScriptExecutionDisabled',{value:true});
  await call('Page.reload');
  await new Promise(resolve=>setTimeout(resolve,550));
  assert(await evaluate(`document.querySelectorAll('.ready').length===0 &&
    [...document.querySelectorAll('.nodes p,nav,summary')].every(el=>el.offsetHeight>0) &&
    document.documentElement.scrollWidth===375`),'No-script layout');
  await call('Emulation.setScriptExecutionDisabled',{value:false});
  console.log(file,'OK');
}
socket.close();