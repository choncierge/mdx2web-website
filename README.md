# mdx2web — Website

Marketing- und Download-Seite für **[mdx2web](https://github.com/choncierge/mdx2web)**, das macOS Desktop-Tool von [IT Choncierge](https://choncierge.de).

> 🌐 **Live:** [mdx2web.choncierge.de](https://mdx2web.choncierge.de) · 🇩🇪 DE · 🇬🇧 EN · 🇫🇷 FR

## Stack

Reines HTML / CSS / Vanilla JS. Kein Framework, kein Build-Step. Eine Schriftart von Google Fonts, sonst keine externen Dependencies.

## Lokal starten

```bash
git clone https://github.com/choncierge/mdx2web-website.git
cd mdx2web-website
python3 -m http.server 8080
# → http://localhost:8080
```

Oder einfach `index.html` per Doppelklick im Browser öffnen.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Deutsch (Default) |
| `en.html` | English |
| `fr.html` | Français |
| `style.css` | Stylesheet, Dark-Mode only |
| `games.js` | Game Center: 7 spielbare Canvas-Games |
| `mdx2web-logo.svg` | Brand-Asset |
| `sitemap.xml` | SEO Sitemap |
| `robots.txt` | Crawler-Hinweise |

## Game Center

Sieben vollständig spielbare Canvas-Games mit Score, Level, Pause und Game-Over-Screen:

| | Spiel | Controls |
|---|---|---|
| 🧱 | Brick Breaker | ← → |
| 🚀 | Space Shooter | ← → ↑ ↓ + Space |
| 🚗 | Road Dodge | ← → |
| 🟦 | Slop Drop | ← → ↓ ↑ + Space |
| 🐍 | Snake | ← → ↑ ↓ |
| 🐞 | Bug Squash | 🖱 Click |
| 🏓 | Reactor Pong | ↑ ↓ |

Alle Spiele: `P` für Pause, `R` für Restart.

## Easter Egg

Versuch mal: ↑ ↑ ↓ ↓ ← → ← → B A

## Deployment

Diese Seite wird via **GitHub Pages** vom `main`-Branch deployed. Push → live in ~1 Minute.

Eigene Domain (`mdx2web.choncierge.de`) wird via `CNAME`-Datei + DNS-Eintrag eingerichtet (siehe [GitHub Pages Custom Domain Docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)).

## TODOs vor Release

- [ ] Echten GitHub-Release-Link verdrahten (sobald App-Release v0.1.0 published)
- [ ] PayPal-Link bestätigen
- [ ] Stripe-Payment-Link einsetzen
- [ ] Echtes Screen-Recording statt Mockup
- [ ] Custom Domain via CNAME einrichten

## Lizenz

MIT — siehe [LICENSE](LICENSE).

---

Made with ☕ + 🎮 + way too much CSS by IT Choncierge
