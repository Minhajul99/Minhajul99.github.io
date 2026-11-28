# Portfolio

Static site: `index.html`, `styles.css`, `script.js`, `assets/`. No build step.

## Preview

Open `index.html` in a browser.

## Publish on GitHub Pages

1. On GitHub, create a public repository named `Minhajul99.github.io`. Do not add a README there.
2. In PowerShell:

```powershell
cd "D:\Education\1. MUN\Portfolio"
git init -b main
git add .
git commit -m "Add portfolio site"
git remote add origin https://github.com/Minhajul99/Minhajul99.github.io.git
git push -u origin main
```

3. In the repository, open Settings, then Pages. Set the source to "Deploy from a branch", `main`, `/ (root)`.
4. After a few minutes the site is at https://minhajul99.github.io

## Update

### Resume and photo

Run these in PowerShell from this folder. Use your own file paths.

```powershell
.\update.ps1 -Resume "C:\path\resume.pdf"
```

```powershell
.\update.ps1 -Photo "C:\path\photo.jpg"
```

```powershell
.\update.ps1 -Resume "C:\path\resume.pdf" -Photo "C:\path\photo.jpg" -Publish
```

- Without `-Publish`, only the local files change.
- `-Publish` commits and pushes the resume and photo. It works after the site is first published.
- The resume must be a PDF. A resume with a phone number is refused, because the site is public.
- The photo is rotated upright, cropped to portrait shape and stripped of metadata.

### Text and projects

Edit `index.html`. Each project is one `<article class="card">` block.
