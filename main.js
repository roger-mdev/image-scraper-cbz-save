const { chromium } = require('playwright-extra')
const stealth = require('puppeteer-extra-plugin-stealth')()
const cheerio = require('cheerio')
const fs = require('fs')
const archiver = require("archiver")
const path = require('path')
const { buffer } = require('stream/consumers')
const { error } = require('console')

chromium.use(stealth)

COMIC_ID = "01J76XYCPSY3C4BNPBRY8JMCBE"
SERIES_TITLE = "Solo-Leveling"
BASE_URL = `https://weebcentral.com/series/${COMIC_ID}/full-chapter-list`
SAVE_DIR = path.join(__dirname, SERIES_TITLE)


const temp_dir = path.join(__dirname, 'temp')

async function buildDirs() {
	fs.rmSync(temp_dir, { recursive: true, force: true })
  await fs.promises.mkdir(temp_dir, {recursive: true}).catch(err => console.log(err))
  await fs.promises.mkdir(SAVE_DIR, {recursive: true})
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

const retry = async (operation, maxRetries = 3, delayMs = 1000) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      console.error(`Attempt ${attempt}/${maxRetries} failed`)

      if (attempt === maxRetries) {
        throw error
      }

      await delay(delayMs)
    }
  }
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
  try {
    const browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()
    await page.goto(`https://weebcentral.com${chapter}`)
    await page.goBack({timeout: 100})
    await page.goForward()
    await page.waitForLoadState('networkidle', {timeout: false})

    await page.waitForSelector('img', {state: 'attached', timeout: 10000})

    const urls = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img')).map(img => img.src)
    })
    await page.waitForLoadState('networkidle')
    await browser.close()

    const filtered_urls = urls.filter(url => url.includes(SERIES_TITLE))

    return filtered_urls
  } catch (err) {
    console.error(err)
  }
}

async function downloadChapter(chapter) {  
  try {  
    for (const [ i, page ] of chapter.entries()) {  
      console.log(`downloading image`, page)
      const imageBuffer = await retry(async () => {
				const response = await fetch(page)
				if (!response.ok) throw new Error(`${response.status} for ${page}`)
				const imageBuffer = await response.arrayBuffer()
				return imageBuffer
			}, 6)
		
      await fs.promises.writeFile(
        `${temp_dir}\\${String(i + 1).padStart(3, "0")}.png`,
        Buffer.from(imageBuffer)
    )
  }} catch (err) {
    console.log(`issue occurred with downloading an image `, err)
    throw err
  }
  await new Promise(resolve => setTimeout(resolve, 3000))
}

async function downloadAll(chapters) {
  for (const [ i, chapter] of chapters.links.entries()) {
		try {
			let urls = await retry(() => getPages(chapter.url))
			await downloadChapter(urls)
			await compressToFinal(chapter.name)
			await buildDirs()		
		} catch (error) {
			console.error(error)
			throw error
		}
	}
}

(async function main() {
  await buildDirs()
  const chapters = await retry(() => getChapters())
  chapters.links.reverse()
  const count = fs.readdirSync(SAVE_DIR).filter(f => f.endsWith('.cbz')).length
  const remaining = chapters.links.slice(count)
  await downloadAll({ links: remaining })
})()