# Image Scraper CBZ Save

## How to Use

### 1. Download the project

Download the project from the [GitHub repository](https://github.com/roger-mdev/image-scraper-cbz-save/archive/refs/heads/main.zip) and extract the ZIP file.

### 2. Find your series

Navigate to your chosen series on the website.

Once you're on the main series page, the URL should look something like this:

```text
https://weebcentral.com/series/01J76XYCPSY3C4BNPBRY8JMCBE/Solo-Leveling
```

You'll need two things from this URL:
- **Series ID:** `01J76XYCPSY3C4BNPBRY8JMCBE`
- **Series title:** `Solo-Leveling`

### 3. Configure the project

Open `main.js` in your preferred text or code editor.

Near the top of the file, locate the following variables and update them:

- `COMIC_ID`: Set this to the series ID from the URL.
- `SERIES_TITLE`: Set this to the exact series title from the URL.

Using the example above:

```js
COMIC_ID = '01J76XYCPSY3C4BNPBRY8JMCBE'
SERIES_TITLE = 'Solo-Leveling'
```

### 4. Open a terminal

Open a terminal in the extracted project folder.

**Windows:** Right-click inside the project folder and select **Open in Terminal**.

### 5. Run the project
---
**This step assumes you have node.js installed and added to path**
---
Inside the terminal 
```node
npm install
```
follow instructions related to **playwright** only
```node
node main.js
```
