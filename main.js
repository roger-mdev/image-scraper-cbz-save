const { chromium } = require('playwright-extra')
const stealth = require('puppeteer-extra-plugin-stealth')()
const cheerio = require('cheerio')
const fs = require('fs')
const archiver = require("archiver")
const path = require('path')
const { buffer } = require('stream/consumers')

chromium.use(stealth)

COMIC_ID = "01J76XY7M0W9WWJ55VJYYB2J1S"
BASE_URL = `https://weebcentral.com/series/${COMIC_ID}/full-chapter-list`
SAVE_DIR = "C:\\Users\\Wiris\\Desktop\\testing_cbz"
SERIES_TITLE = "Tower-Of-God"

const temp_dir = path.join(__dirname, 'temp')

async function buildDirs() {
  await fs.promises.mkdir(temp_dir, {recursive: true}).catch(err => console.log(err))
  await fs.promises.mkdir(path.dirname(SAVE_DIR), {recursive: true})
}

async function compressToFinal(name) {
  const output = fs.createWriteStream(path.join(SAVE_DIR, `${name}.cbz`))
  const archive = new archiver.ZipArchive({
    zlib: { level: 6 },
  })

  const done = new Promise((resolve, reject) => {
    output.on('close', () => {
      console.log(`${archive.pointer()} total bytes written`)
      resolve()
    })
    archive.on('error', reject)
    output.on('error', reject)
  })

  archive.pipe(output)
  archive.directory(temp_dir, false)
  await archive.finalize()
  await done 

  fs.rmSync(temp_dir, { recursive: true, force: true })
}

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

      await fs.promises.writeFile(
        `${temp_dir}\\${String(i + 1).padStart(3, "0")}.png`,
        Buffer.from(imageBuffer)
    )
  }} catch (err) {
  console.log(`issue occured with downloading an image `, err)
}
  await new Promise(resolve => setTimeout(resolve, 3000))
}

async function downloadAll(chapters) {
  for (const [ i, chapter] of chapters.links.entries()) {
    let urls = await getPages(chapter.url)
    await downloadChapter(urls)
    await compressToFinal(chapter.name)
    await buildDirs()
  }
}

(async function main() {
  buildDirs()
  const chapters = await getChapters()
  chapters.links.reverse()
  await downloadAll(chapters)
})()
