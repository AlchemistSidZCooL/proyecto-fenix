const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const https = require('https');

const outDir = path.join(__dirname, '../assets');

async function download(url, filename) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filename);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', (err) => {
      fs.unlink(filename, () => {});
      reject(err);
    });
  });
}

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  const urls = new Set();
  
  page.on('response', (response) => {
      const url = response.url();
      if (url.includes('canva') && (url.endsWith('.mp4') || url.endsWith('.jpg') || url.endsWith('.png'))) {
          urls.add(url);
      }
  });

  await page.goto('https://edissoncastanosite.my.canva.site/portafoliodisenografico', { waitUntil: 'networkidle0' });

  await page.evaluate(async () => {
      await new Promise((resolve) => {
          let totalHeight = 0;
          let distance = 500;
          let timer = setInterval(() => {
              window.scrollBy(0, distance);
              totalHeight += distance;
              // Trigger any lazy load elements explicitly
              const elements = document.querySelectorAll('*');
              for(const el of elements) {
                  if(el.scrollIntoView) el.scrollIntoView();
              }
              if (totalHeight >= 15000) { 
                  clearInterval(timer);
                  resolve();
              }
          }, 300);
      });
  });
  
  // wait for requests to finish
  await new Promise(r => setTimeout(r, 5000));
  
  console.log(`Found ${urls.size} media URLs.`);

  for (const mediaUrl of urls) {
      const filename = mediaUrl.split('/').pop().split('?')[0];
      if (filename.length > 5) {
          const filepath = path.join(outDir, filename);
          if (!fs.existsSync(filepath)) {
              try {
                  await download(mediaUrl, filepath);
                  console.log(`Downloaded: ${filename}`);
              } catch (e) { }
          }
      }
  }

  await browser.close();
})();
