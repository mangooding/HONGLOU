// Run after catalog.cjs. Uses a local Chrome plus the playwright and sharp packages.
'use strict';
const {chromium} = require('playwright');
const sharp = require('sharp');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const file = name => path.join(__dirname, '..', name);
(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-extensions']});
  sharp.cache(false);
  sharp.concurrency(2);
  try {
    const page = await browser.newPage({acceptDownloads:true});
    page.on('pageerror',error=>console.error(error.message));
    await page.goto(pathToFileURL(file('index.html')).href+'#scroll');
    await page.waitForFunction(() => document.querySelector('#groupCount').textContent.startsWith('全卷共'),null,{timeout:90000});
    const strips=[];
    let width,height;
    for(let top=0;top<(height||1);top+=512){
      const band=await page.evaluate(y=>Roll.printStrip(y,512),top);
      width=band.width;height=band.height;
      strips.push({input:Buffer.from(band.data,'base64'),top,left:0});
    }
    await browser.close();
    const target = file('art/scroll.jpg');
    await sharp({create:{width,height,channels:3,background:'#f4e3bf'}})
      .composite(strips).jpeg({quality:96,chromaSubsampling:'4:2:0'}).toFile(target);
    await sharp(target).resize({width:Math.min(width,2592)}).webp({quality:88}).toFile(file('art/preview.webp'));
    console.log('红楼群芳图',width,'×',height);
  } finally {
    if(browser.isConnected())await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
