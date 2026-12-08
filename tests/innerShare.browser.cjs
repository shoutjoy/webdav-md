const { chromium } = require('C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const browser = await chromium.launch({channel:'chrome',headless:true});
 const page = await browser.newPage();
 const fs = require('node:fs'); const path = require('node:path');
 const assert = require('node:assert/strict');
 async function checkDownload(name, content) {
   const pending=page.waitForEvent('download');
   await page.getByRole('button',{name:'.md 다운로드'}).click();
   const download=await pending; assert.equal(download.suggestedFilename(),name);
   const stream=await download.createReadStream(); const chunks=[];
   for await(const chunk of stream) chunks.push(chunk);
   assert.equal(Buffer.concat(chunks).toString('utf8'),content);
 }
 await page.route('http://share.test/**', route => {
 const pathname = new URL(route.request().url()).pathname;
 const file = path.join(process.cwd(), 'dist', pathname === '/' ? 'index.html' : pathname);
 const mime = {'.js':'application/javascript','.css':'text/css','.html':'text/html'};
 return route.fulfill({path:fs.existsSync(file)?file:path.join(process.cwd(),'dist/index.html'),contentType:mime[path.extname(file)]||'text/html'});
 });
 page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 await page.addInitScript(()=>{localStorage.setItem('webdav-file-tools-mode','always'); sessionStorage.setItem('webdav-viewer-active-session',JSON.stringify({url:'https://nas.test',username:'fixture-user',password:'fixture-password'}));});
 await page.route('https://nas.test/**',route=>{
 const req=route.request(); const u=new URL(req.url());
 if(req.method()==='PROPFIND') return route.fulfill({status:207,contentType:'application/xml',body:`<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response><d:response><d:href>/${encodeURIComponent('결과.md')}</d:href><d:propstat><d:prop><d:resourcetype/><d:getcontentlength>32</d:getcontentlength><d:getlastmodified>Mon, 30 Nov 2026 00:00:00 GMT</d:getlastmodified></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`});
 if(req.method()==='GET' && decodeURIComponent(u.pathname)==='/결과.md') return route.fulfill({body:'# 내부 문서\n한글 결과 😀',contentType:'text/plain'});
 return route.fulfill({status:404,body:''});
 });
 await page.route('**/api/webdav-shares',r=>r.fulfill({status:404,contentType:'text/html',body:'<!doctype html><html>static host</html>'}));
 await page.goto('http://share.test/'); await page.waitForTimeout(1000);
 await page.getByTitle('pwShare / innerShare / 내부 링크 만들기').first().click({timeout:15000});
 await page.getByRole('button',{name:'innerShare',exact:true}).click();
 await page.getByRole('button',{name:'innerShare 링크 만들기'}).click();
 await page.getByText('공유 링크 생성 완료').waitFor();
 const link=await page.locator('input[readonly]').inputValue();
 if(link.includes('fixture-password')||!link.includes('#innerShare=v1.')) throw Error('bad snapshot');
 await page.goto(link);
 await page.getByRole('heading',{name:'내부 문서'}).waitFor();
 await page.getByText('한글 결과 😀').waitFor();
 await checkDownload('결과.md','# 내부 문서\n한글 결과 😀');
 console.log('PASS: real dialog -> HTML API fallback -> innerShare snapshot -> rendered Korean Markdown');
 await page.goto('http://share.test/?document=%2F%EA%B2%B0%EA%B3%BC.md&server=https%3A%2F%2Fnas.test');
 await page.locator('[data-remote-path="/결과.md"][aria-selected="true"]').waitFor();
 console.log('PASS: authenticated internal link opens document editor');
 await page.route('**/api/webdav-shares/*', r => {
   const isPw = r.request().url().includes('/protected');
   if(isPw && r.request().headers()['x-share-password'] !== 'correct') return r.fulfill({status:401,json:{error:'비밀번호 확인',passwordRequired:true}});
   return r.fulfill({json:{name:'기존 공유.md',mode:isPw?'pwShare':'openShare'}});
 });
 await page.route('**/api/webdav-shares/*/content', r => r.fulfill({body:'# 기존 링크 호환',contentType:'text/plain'}));
 await page.goto('http://share.test/?openShare=legacy');
 await page.getByRole('heading',{name:'기존 링크 호환'}).waitFor();
 await page.getByText('innerShare',{exact:true}).waitFor();
 console.log('PASS: legacy openShare URL remains readable with innerShare label');
 await page.goto('http://share.test/?pwShare=protected');
 await page.getByPlaceholder('공유 비밀번호').fill('correct');
 await page.getByRole('button',{name:'문서 열기'}).click();
 await page.getByRole('heading',{name:'기존 링크 호환'}).waitFor();
 await checkDownload('기존 공유.md','# 기존 링크 호환');
 console.log('PASS: pwShare password gate preserved, and snapshot/API .md downloads preserve source');
 await page.goto('http://share.test/#innerShare=v1.broken');
 await page.getByText(/공유 링크가 손상/).waitFor();
 console.log('PASS: malformed snapshot shows readable error');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
