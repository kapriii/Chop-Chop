# Chop Chop

Makes a seamless contact sheet from a video, entirely in your browser. No install, server or dependencies.

## Publish on GitHub Pages
1. Sign in at github.com and create a **public** repository named `chop-chop`.
2. Choose **Add file > Upload files** and upload `index.html`, `style.css`, `app.js`, `theme.js` and `README.md` to the top level. Commit.
3. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a few minutes your link appears there: `https://YOUR-USERNAME.github.io/chop-chop/`

Upload only these files. Never upload your videos or the old `jobs` folder.

## What runs where
| Feature | GitHub Pages | Needs a backend or local app |
|---|---|---|
| Frame extraction, preview, contact sheet, PNG/JPG download | Yes | No |
| Formats the browser cannot play (some MKV, MOV, HEVC) | No | Convert to MP4 first |
| Transcripts and subtitles | Not included | Not included (would need a speech model) |

## Every file operation
- **Upload video:** the browser reads the file you pick. It is not sent anywhere or changed.
- **Analyze video:** frames are held in memory and vanish when you close the tab.
- **Download picture:** writes one new image to your Downloads folder, only when you click.
- The app cannot delete files and stores only your theme in this browser.

## Changes
**Removed:** Delete and Save buttons, saved projects and dashboard, automatic deletion (`shutil.rmtree`, `unlink`), Python server, `start.bat`, FFmpeg, Faster-Whisper transcription, SRT, ZIP package, prompt copying, dashboard page.

**Updated:** extraction runs in the browser at original resolution; frames are evenly spaced (the old near-duplicate skipping is gone); gapless sheet; JPG (default) and PNG download; 4 columns by default; project name or number as file name; preview fits the screen.

Your old `jobs` folder is left as it is.

## Limits
- Large videos need a lot of memory, especially on phones. Use fewer frames if a download fails.
- Frames keep full pixel dimensions. PNG adds no loss; JPG (quality 95) compresses slightly.

## Security review (manual code reading, not an independent audit)
- No third-party code, analytics, `eval` or `innerHTML`.
- A Content Security Policy blocks script-initiated network requests and outside scripts.
- GitHub serves the page and may log visits (such as IP address). Videos are never uploaded.
- Anyone with access to your GitHub account could change the site, so turn on two-factor authentication.
- No software can be guaranteed completely safe, and no antivirus result is promised. If it warns you, do not add an exclusion; read the warning and report a false positive to the vendor.

**Remove (×) and Reset:** clear the video and frames from the page only. No file on your device is deleted.

**Frames** is the total for all videos, split evenly.

## Where to edit
| File | Contents |
|---|---|
| `index.html` | Text and buttons |
| `style.css` | Colors, sizes and layout (each part is numbered) |
| `app.js` | Frame capture and download |
| `theme.js` | Light and Dark mode |
