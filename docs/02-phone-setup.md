# Put Magana on your Android phone

> **Your app's address: https://endlesskeno.github.io/Magana/**
> Steps 1–3 below are already done (repository `endlesskeno/Magana`, GitHub Pages turned on and set to
> publish automatically with GitHub Actions). Skip to **step 4**.

Magana is a website that installs like an app. To work offline and install, it has to be served over
**https** — so it needs to live on a free hosting site. Below is the free option that works best for an
app this size (about 145 MB, mostly audio): **GitHub Pages**.

You only do steps 1–3 once. Allow about 20–30 minutes, on a laptop, on Wi-Fi.

## 1. Create a free GitHub account

Go to github.com and sign up (free). Pick a username you don't mind being in a web address —
your app will live at `https://YOUR-USERNAME.github.io/magana/`.

## 2. Create a repository and upload the app

1. Click **+** (top right) → **New repository**.
2. Name: `magana`. Visibility: **Public** (free GitHub Pages needs public). Click **Create repository**.
3. On the new page, click **uploading an existing file**.
4. Open the project's `app` folder on your laptop. Select **everything inside it**
   (`index.html`, `sw.js`, `manifest.webmanifest`, and the folders `audio`, `books`, `css`, `icons`, `js`)
   and drag it all onto the upload area. Upload the *contents* of `app`, not the `app` folder itself.
5. Wait for all files to finish uploading, then click **Commit changes**.
   If the browser struggles with everything at once, upload in two batches: first everything except `audio`,
   then the `audio` folder.

What becomes public: the app, the lessons, and the public-domain recordings. **Your progress is never uploaded** —
it stays on your phone.

## 3. Turn on GitHub Pages

1. In the repository: **Settings** → **Pages** (left menu).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Branch: **main**, folder: **/ (root)** → **Save**.
4. Wait 1–3 minutes, refresh the page. It shows your address: `https://YOUR-USERNAME.github.io/magana/`.

## 4. Install on your phone

1. On your Android phone, open that address in **Chrome**.
2. Tap the **⋮** menu → **Add to Home screen** (or **Install app**) → **Install**.
3. Open Magana from your home screen. It now runs full-screen like an app.

## 5. First run (on Wi-Fi)

1. **Settings:** write your habit plan ("After I eat breakfast…") and your Hausa-speaking friend's name.
   Leave **Data saver** on **Auto**: it switches on by itself when you're on mobile data or offline.
2. **Learn → Download audio** on Units 0, 2 and 3 (a few MB each).
3. **Learn → Listen & repeat:** open FSI Unit 1 and tap **Download for offline**. Download more units whenever you're on Wi-Fi.
4. Set a **repeating phone alarm** at your habit moment, named "Hausa: 5 min".
5. Now even with no data, your lessons and downloaded audio work.

## Getting updates

When we add lessons in a future session, the changes are committed in this folder. Then either:
- open **GitHub Desktop** → **Push origin**, or
- on a slow connection, run `tools\push-batches.ps1` (it uploads one commit at a time and retries).

GitHub rebuilds the site automatically a minute or two after each upload.
On the phone, open Magana, close it, and open it again: the new version loads the second time. Your progress is kept.

## Back up your progress

Everything you've done lives only on your phone. Once a month: **Settings → Back up**, then send the file to yourself
(WhatsApp or email). **Restore** loads it on a new phone.

## Alternative hosts

Netlify (app.netlify.com) and Cloudflare Pages also host static sites for free, with drag-and-drop upload of the `app` folder.
Any of them works the same way: you get an https address, open it in Chrome, and install.
