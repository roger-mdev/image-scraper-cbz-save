const { chromium } = require('playwright')
const cheerio = require('cheerio')
const fs = require('fs/promises')

COMIC_ID = "01J76XY7M0W9WWJ55VJYYB2J1S"
BASE_URL = `https://weebcentral.com/series/${COMIC_ID}/full-chapter-list`
SAVE_DIR = "C:\\Users\\Wiris\\Desktop\\testing_cbz"
SERIES_TITLE = "Tower-Of-God"

const urls = []

async function download() {
  const response = await fetch(BASE_URL)
  const raw = await response.text()  
  fs.writeFile("raw.txt", raw)
  getChapters(raw)
}

async function getPages(chapter) {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  
  page.on('request', async (request) => {
    const url = request.url()

    if(
      request.resourceType() === 'image' &&
      url.endsWith('.png') &&
      url.includes(`/${SERIES_TITLE}/`)
    ) {
      urls.push(url)
    }
  })

  await page.goto(chapter)
  // think there is a timing issue here check later
  testUrl()
}

function testUrl()  { 
  console.log("test url running")
  console.log(urls[0], " urls array[0]")
}

async function getChapters(html) {
  const $ = cheerio.load(html)
  const links = $.extract({
    links: [{selector: "div a", value: "href"}]
  })
  console.log("links url in getchapter ", links.links[0])
  getPages(links.links[0])
  // for (let i = 1; i > links.links.length; ++i)
  // {

  // }
}

download()