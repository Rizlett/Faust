# Faust Notebook

A Notion-style notebook (HTML, CSS, JavaScript; no build step) with voxel scenes and AR.

## Run on your computer
    python3 -m http.server 8000
Open http://localhost:8000 (double-clicking index.html will not work).

## Deploy on Render
1. Create a new repository on GitHub.
2. Upload the *contents* of this folder, so index.html is at the top level:
       git init
       git add .
       git commit -m "Faust notebook"
       git branch -M main
       git remote add origin https://github.com/YOUR-NAME/faust-notebook.git
       git push -u origin main
   (Or on GitHub: Add file > Upload files, and drag everything in, including the folders.)
3. At https://dashboard.render.com choose New > Static Site and connect the repository.
4. Branch: main. Build command: leave empty. Publish directory: .
5. Press Create Static Site. You get an https://....onrender.com address.

render.yaml lets you use New > Blueprint instead of steps 3-5.

## Publishing your edits
Edits are saved only in the browser you made them in. To publish them:
1. Press Export; you get content.json.
2. Replace data/content.json in the repository with it, commit and push.
3. Render redeploys automatically.
Press Export regularly as a backup too. Clearing browser data erases unpublished edits.

Uploaded files are stored inside content.json, so keep them small (GitHub's web upload
takes files up to 25 MB). For big videos, use a link block.

## AR
1. Open an event page on your phone and press View 3D / AR > AR on picture.
2. Show the same picture on a second screen, or print it ("Open picture").
3. Allow the camera and point it at the picture. The first run prepares the picture, which takes a while.
4. "Stand / Face" switches between a picture lying flat and one standing upright.

Needs HTTPS (Render provides it) and internet access for the three.js 0.160.0 and MindAR 1.2.5 libraries.
