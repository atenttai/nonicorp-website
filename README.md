# NONICORP Website

Static cosmic minimalist website for **NONICORP** (founded by Chrisanthos Nonis in Cyprus) — home of **NoniPass**.

Built with plain HTML, CSS, and JavaScript for effortless hosting on **GitHub Pages** (with zero build step).

## Structure

- `index.html` — Main layout, inline split-N logo mark, vertical navigation, and section content templates
- `styles.css` — Deep purple starry cosmos styling, glowing Earth globe, glass overlay panels, and responsive mobile bottom-sheet layout
- `script.js` — Animated starfield canvas, expandable `=` menu, section routing (`#mission`, `#areas`, etc.), subtle parallax, and contact form handler
- `assets/` — Night-side Earth globe image and original logo reference
- `.github/workflows/pages.yml` — Automatic GitHub Pages deployment workflow

## Keeping Your Email Private (Contact Form)

The contact form does **not** expose any email address in the source code. To activate email delivery for free:

1. Create a free account at [Formspree](https://formspree.io) (50 submissions/month free) or [Web3Forms](https://web3forms.com).
2. Copy your form endpoint URL (for example: `https://formspree.io/f/yourFormId`).
3. Open `script.js` and paste it into:
   ```js
   const CONTACT_FORM_ENDPOINT = 'https://formspree.io/f/yourFormId';
   ```
4. Commit and push to `main`.

## Deploying to GitHub Pages

1. Create a new **public** repository on GitHub (e.g. `nonicorp-website`).
2. Push this folder to the `main` branch:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/nonicorp-website.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. Your site will automatically deploy and be live at `https://YOUR_USERNAME.github.io/nonicorp-website/`.
