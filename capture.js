const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  const url = 'http://localhost:3000';
  console.log(`Navigating to ${url}...`);
  
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 0 });
  } catch (e) {
    console.error(`Failed to reach ${url}. Error:`, e);
    await browser.close();
    process.exit(1);
  }

  // Force Light Mode
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.evaluate(() => localStorage.setItem('ulamify_theme', 'light'));
  await page.reload({ waitUntil: 'networkidle2' });

  // Hide scrollbar and Next.js dev indicator
  await page.addStyleTag({ content: 'body { overflow: hidden !important; } ::-webkit-scrollbar { display: none; } nextjs-portal { display: none !important; } #nextjs-toast { display: none !important; } [data-nextjs-toast] { display: none !important; }' });

  const captureDevice = async (name, width, height, dpr = 2) => {
    console.log(`Capturing ${name} screenshots...`);
    await page.setViewport({ width, height, deviceScaleFactor: dpr });
    
    // Screen 1: Top
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: `store-assets/screenshots/${name}-1.png` });

    // Screen 2: Scrolled
    await page.evaluate(() => window.scrollTo(0, 600));
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: `store-assets/screenshots/${name}-2.png` });

    // Screen 3: AI Search
    console.log(`  -> Running AI Search for ${name}...`);
    await page.evaluate(() => window.scrollTo(0, 0));
    
    // Type ingredients
    await page.type('#ingredient-input', 'chicken');
    await page.keyboard.press('Enter');
    await page.type('#ingredient-input', 'soy sauce');
    await page.keyboard.press('Enter');
    await page.type('#ingredient-input', 'onion');
    await page.keyboard.press('Enter');
    
    // Click Search
    await page.click('#find-recipes-btn');
    
    // Wait for the AI search to finish (button becomes re-enabled)
    try {
      await page.waitForFunction(() => {
        const btn = document.querySelector('#find-recipes-btn');
        return btn && !btn.disabled;
      }, { timeout: 20000 });
    } catch (e) {
      console.log(`  -> Search timed out for ${name}. Taking screenshot anyway.`);
    }
    
    // Wait for images to render
    await new Promise(r => setTimeout(r, 2000));
    
    // Hide the Next.js dev indicator (already applied at page load)

    // Scroll down to perfectly frame the AI section including the "What's in your ref?" heading
    await page.evaluate(() => {
      const heading = document.querySelector('#ai-heading');
      if (heading) {
        heading.scrollIntoView({ behavior: 'instant', block: 'start' });
        // Add an even larger offset to ensure the heading easily clears the sticky navbar on all devices
        window.scrollBy(0, -250);
      } else {
        window.scrollTo(0, 500); // Fallback if ID is missing
      }
    });
    await page.screenshot({ path: `store-assets/screenshots/${name}-3.png` });

    // Reload the page to reset state for the next device
    await page.reload({ waitUntil: 'networkidle2' });
    await page.addStyleTag({ content: 'body { overflow: hidden !important; } ::-webkit-scrollbar { display: none; } nextjs-portal { display: none !important; } #nextjs-toast { display: none !important; } [data-nextjs-toast] { display: none !important; }' });
  };

  if (!fs.existsSync('store-assets/screenshots')) {
    fs.mkdirSync('store-assets/screenshots', { recursive: true });
  }

  const delay = ms => new Promise(res => setTimeout(res, ms));

  await captureDevice('phone', 412, 915);
  console.log('Waiting 15s to avoid API rate limits...');
  await delay(15000);
  
  await captureDevice('tablet-7inch', 600, 960);
  console.log('Waiting 15s to avoid API rate limits...');
  await delay(15000);
  
  await captureDevice('tablet-10inch', 800, 1280);

  console.log('All screenshots captured successfully in store-assets/screenshots/!');
  await browser.close();
})();
