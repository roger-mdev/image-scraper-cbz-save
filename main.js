const { chromium } = require('playwright-extra')
const stealth = require('puppeteer-extra-plugin-stealth')()
const cheerio = require('cheerio')
const fs = require('fs/promises')
const { buffer } = require('stream/consumers')

chromium.use(stealth)

COMIC_ID = "01J76XY7M0W9WWJ55VJYYB2J1S"
BASE_URL = `https://weebcentral.com/series/${COMIC_ID}/full-chapter-list`
SAVE_DIR = "C:\\Users\\Wiris\\Desktop\\testing_cbz"
SERIES_TITLE = "Tower-Of-God"

async function getChapters() {
  const response = await fetch(BASE_URL)
  const raw = await response.text()  
  const $ = cheerio.load(raw)
  const links = $.extract({
    links: [{
      selector: "div a",
      value: (el) => {
        return {
          url: $(el).attr("href"),
          name: $(el).find("span:nth-child(2) span:first-child").first().text()
        };
      }
    }]
  });

  return links
}

async function getPages(chapter) {

  console.log(`chapters recived by getPages`, chapter)
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.goto(chapter)
  await page.waitForLoadState('networkidle')

  await page.waitForSelector('img', {state: 'attached', timeout: 10000})

  const urls = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('img')).map(img => img.src)
  })
  await page.waitForLoadState('networkidle')
  await browser.close()

  const filtered_urls = urls.filter(url => url.includes(SERIES_TITLE))

  return filtered_urls
}

async function downloadChapter(chapter) {
  try {  
    for (const [ i, page ] of chapter.entries()) {  
      console.log(`downloading image`, page)
      const response = await fetch(page)
      const imageBuffer = await response.arrayBuffer()

      await fs.writeFile(
        `${SAVE_DIR}\\${String(i + 1).padStart(3, "0")}.png`,
        Buffer.from(imageBuffer)
    )
  }} catch (err) {
  console.log(`issue occured with downloading an image `, err)
}
  await new Promise(resolve => setTimeout(resolve, 3000))
}

async function downloadAll(chapters) {
  for (const chapter of chapters.links) {
    let urls = await getPages(chapter.url)
    await downloadChapter(urls)
  }
}

(async function main() {
  const chapters = await getChapters()
  await downloadAll(chapters)
})()
