import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';
import { directoryTool } from './publish.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

test('publisher resolves the shared directory tool beside the app',()=>{
  assert.equal(fileURLToPath(directoryTool),resolve('..','webapp-kit','tools','public-directory.mjs'));
});

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const directoryLink = /<a id="moreApps" class="more-apps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/;
  assert.match(html, directoryLink);
  assert.doesNotMatch(html.replace(directoryLink, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('R042 plain-text byline beside version and Help footer directory link', () => {
  for (const file of ['index.html', 'offline.html']) {
    const doc = read(file);
    const header = doc.match(/<header>([\s\S]*?)<\/header>/)[1];
    assert.match(header, /<div class="release" dir="ltr"><small id="version"><\/small> <small class="byline">by TaiOne<\/small><\/div>/);
    const releaseTag = header.match(/<div class="release"[^>]*>[\s\S]*?<\/div>/)[0];
    assert.doesNotMatch(releaseTag, /<a\b|<button\b|tabindex|href|onclick/i);
    assert.match(doc, /<footer>[\s\S]*?<a id="moreApps" class="more-apps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[\s\S]*?<\/footer>/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne'), lang + ' moreAppsLabel');
  }
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.orientation,'portrait-primary');
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and the drink survives installation', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', drink:busy ? "coffee" : "water",
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,0);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset and provide public names for every locale', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.ok(css.includes('top:calc(var(--top) + var(--top-gap))'));
  for(const [turn,angle,edge] of [[90,-90,'west'],[180,180,'south'],[270,90,'east']]){
    const rule=css.split(':root[data-turn="'+turn+'"] {').find(part=>part.split('}')[0].includes('--angle:'+angle+'deg'));
    assert.ok(rule?.split('}')[0].includes('--top:var(--'+edge+')'));
  }
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  for(const label of Object.values(names)) assert.ok(label.trim() && label!=='drinks');
  assert.equal(names['zh-TW'],'飲料杯');
  assert.equal(names['zh-CN'],'饮料杯');
  assert.equal(names.en,'Drinking Glass');
});
import './physics.test.mjs';

test('compact glass controls stay in the header and the full names stay in the menu',()=>{
  const page=read('index.html');
  const header=page.match(/<header>([\s\S]*?)<\/header>/)[1];
  const buttons=[...header.matchAll(/<button id="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(buttons,['pick','refill','motion','sound','help']);
  assert.doesNotMatch(page,/id="dock"/);
  assert.match(header,/id="pick"[^>]*aria-controls="picker"/);
  assert.doesNotMatch(header,/<(?:canvas|img)\b/);
  const pick=header.match(/<button id="pick"[^>]*>([\s\S]*?)<\/button>/)[1];
  assert.equal(pick.replace(/<svg\b[\s\S]*?<\/svg>/g,'').trim(), '');
  assert.match(pick,/<svg[^>]*><path [^>]+\/><\/svg>/);
  for(const t of Object.values(messages)){
    for(const key of ['choose','refill','motion','enable','disable','active','retry','waiting','upright','lockTip','sound','help','tabClassic','tabWild','desktopHint','switchDrink','shareDrink','water','beer','cola','coffee','milk','bee','scorpion','egg','octopus','eyeball','roach','clock','galaxy','lava','glitch','fairy','puffer','storm','cilantro','duck','ice']){
      assert.ok(t[key]?.trim(), key);
    }
  }
});

test('Pages links and sitemap match the automatic entry and all languages',()=>{
  const base='https://peterkuo.github.io/drinks/';
  const html=read('index.html');
  assert.ok(html.includes('<link rel="canonical" href="'+base+'">'));
  const links=[...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m=>m.slice(1));
  const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const expected=[['x-default',base],...Object.keys(messages).map(code=>[code,base+'?lang='+code])];
  assert.deepEqual(links,expected);
  assert.deepEqual(urls,expected.map(([,url])=>url));
  for(const url of urls)assert.ok(read('README.md').includes(']('+url+')'));
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/drinks/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/drinks/');
    assert.equal(u.searchParams.get('t'),'drinks');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///drinks/index.html','http://localhost/drinks/',
    'https://example.org/drinks/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R2 spec: design tokens, Open Graph, reduced motion, R053 share, error escape hatch and schemaVersion', () => {
  const html = read('index.html');
  const css = read('style.css');
  const app = read('app.js');
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:44px']) {
    assert.ok(css.includes(token), 'missing CSS token ' + token);
  }
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /#pickerTabs button\s*\{[^}]*min-height:var\(--tap-min\)/);
  for (const prop of ['og:type', 'og:title', 'og:description']) {
    assert.match(html, new RegExp(`property="${prop}"\\s+content="[^"]+"`));
  }
  assert.match(html, /<dialog id="guideBox"[\s\S]*?id="shareBtn"[\s\S]*?id="language"/);
  assert.match(html, /id="toast" role="status" aria-live="polite"/);
  assert.match(html, /id="mainToast" role="status" aria-live="polite"[^>]*popover="manual"/);
  assert.doesNotMatch(html, /id="empty(?:Actions|Refill|Pick|Share)"/);
  assert.match(html, /id="errorBanner" role="alert"[^>]*hidden/);
  assert.match(app, /urlParams\.get\('drink'\)/);
  assert.match(app, /'\?drink='\+encodeURIComponent\(kind\)/);
  assert.match(app, /schemaVersion/);
  assert.match(app, /addEventListener\('error'/);
  assert.match(app, /addEventListener\('unhandledrejection'/);
  assert.match(app, /navigator\.share/);
  assert.match(app, /e\.key==='\?'/);
  assert.doesNotMatch(app, /location\.reload/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['share', 'copied', 'shareFailed', 'errorTitle', 'errorBody', 'errorReload', 'errorReset']) {
      assert.ok(t[key]?.trim(), `${lang} missing ${key}`);
    }
  }
});

import '../tests/constitution.test.mjs';
