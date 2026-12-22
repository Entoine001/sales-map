# Amazon and Tesla sales map

Interactive world map of where Amazon and Tesla make their sales, 2000 to 2025.

## Publish with GitHub Pages
1. Create a public repository on github.com (for example `sales-map`).
2. Choose **Add file > Upload files**, drag in everything from this folder (keep the `data`, `img` and `map` folders) and commit.
3. Open **Settings > Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, then save.
4. After a minute or two the site is live at `https://YOUR-NAME.github.io/sales-map/`.

Opening `index.html` directly from your disk will not work, because browsers block local data files. To test locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Files
| File | What it holds |
|---|---|
| `index.html` | Page structure and section styles |
| `style.css` | Colours for light and dark mode, shared styles |
| `app.js` | Map, timeline, charts |
| `data/sales.csv` | Every figure, with its source link |
| `map/world.svg` | World map by amCharts |
| `img/` | Company logos |

## Data
Amounts are in millions of US dollars. `calculated = yes` marks a figure worked out as the published total minus the published places.

## Credits
Map by [amCharts](https://www.amcharts.com/svg-maps/): keep the credit link and check its licence for your use. Drawn with [D3](https://d3js.org). Not affiliated with Amazon or Tesla; logos are trademarks of their owners.
