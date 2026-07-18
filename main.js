const { chromium } = require('playwright')
const cheerio = require('cheerio')
const fs = require('fs/promises')
const { domainToASCII } = require('url')
const { link } = require('fs')

COMIC_ID = "01J76XY7M0W9WWJ55VJYYB2J1S"
BASE_URL = `https://weebcentral.com/series/${COMIC_ID}/full-chapter-list`
SAVE_DIR = "C:\\Users\\Wiris\\Desktop\\testing_cbz"
const urls = []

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
}

getChapters()

// async function getPages(chapter) {
//   const browser = await chromium.launch()
//   const page = await browser.newPage()
  
//   page.on('request', async (request) => {
//     const url = request.url()

//     if (
//       request.resourceType() === 'image' &&
//       url.endsWith('.png') &&
//       url.includes(`/${SERIES_TITLE}/`)
//     ) {
//       urls.push(url)
//     }
//   })

//   await page.goto(chapter)
//   // think there is a timing issue here check later
//   testUrl()
// }