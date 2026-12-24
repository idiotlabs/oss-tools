import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../js/metrics.js',import.meta.url),'utf8');

function visit(pref,privacy=false){
  const events={}, tags=[], controls=[{},{}], crumbs=[];
  const ctx={
    location:new URL('https://idiotlabs.github.io/oss-tools/ime/?secret=never#secret'),
    navigator:{globalPrivacyControl:privacy},URL,
    document:{
      referrer:'https://www.google.com/search?q=never',title:'IME',
      get cookie(){return 'dil_ga=123; unrelated=456'},set cookie(x){crumbs.push(x)},
      createElement:()=>({setAttribute(){},querySelectorAll:()=>controls}),
      querySelector:()=>({append(){}}), body:{append(){}},
      head:{append:el=>tags.push(el)},addEventListener:(k,fn)=>events[k]=fn
    },
    localStorage:{getItem:()=>pref,setItem(){}},
    window:{addEventListener(){}}
  };
  vm.runInNewContext(src,ctx);
  return {ctx,tags,controls,events,crumbs};
}
test('default, refusal and privacy signal make no requests',()=>{
  for (const v of [visit(null),visit('no'),visit('yes',true)]) assert.equal(v.tags.length,0);
});
test('consent sends sanitized metrics only and revocation stops events',()=>{
  const {ctx,tags,controls,events,crumbs}=visit(null);
  controls[0].onclick();
  assert.equal(tags.length,1);
  events['install-copied']();
  for (const hostname of ['github.com','pypi.org']) {
    events.click({target:{closest:s=>s==='a[href]'?{hostname}:null}});
  }
  const queue=ctx.window.dataLayer;
  assert.deepEqual(Array.from(queue).filter(a=>a[0]==='event').map(a=>a[1]),['page_view','install_copy','github_click','registry_click']);
  assert.ok(!JSON.stringify(queue).includes('never'));
  const n=queue.length;
  controls[1].onclick();
  events['install-copied']();
  assert.equal(queue.length,n);
  assert.equal(crumbs.length,1);
});
