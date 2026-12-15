# Buddah websites

Five complete website designs for Buddah (buy, sell and swap phones, laptops and accessories). Pick one.

Open **`index.html`** to see all five side by side with live previews.

| # | File | Style | Best for |
|---|---|---|---|
| 1 | `counter.html` | Full online shop: basket, product pop-ups, sell & swap calculator, repair requests, 3 colour themes | Selling a lot online |
| 2 | `plain.html` | Calm one-column page about the business, serif text, short price list | A simple, trustworthy business page |
| 3 | `market.html` | Loud flyer style, sideways-scrolling price tags, a WhatsApp button on every item, Swap Desk | Standing out, quick WhatsApp sales |
| 4 | `showroom.html` | Dark and premium, one featured device per screen, clean stock list, exchange calculator | High-end phones and MacBooks |
| 5 | `chat.html` | The whole site is a guided chat that ends on WhatsApp | Customers who'd rather just ask |

## Using the one you pick

1. Rename the chosen file to `index.html` (delete or rename the current `index.html` chooser first).
2. You can delete the other design files, but keep the `js/`, `css/` and `assets/` folders.
3. Upload the whole folder to a host. Netlify Drop (app.netlify.com/drop) is free: drag the folder onto the page.

## One settings file for all five: `js/data.js`

Every design reads from this file, so you only edit it once. Look for `>>> EDIT`.

| What | Setting | Now |
|---|---|---|
| WhatsApp (every order, swap and repair message goes here) | `shop.whatsapp` | 2349018371235 |
| Phone shown on the site | `shop.phoneDisplay`, `shop.phoneLink` | +234 901 837 1235 |
| Currency | `shop.currency` | Naira (NGN) |
| Address and Google Maps link | `shop.address`, `shop.mapsLink` | **placeholder** |
| Email, Instagram, TikTok | `shop.email`, `shop.instagram`, `shop.tiktok` | **placeholder / hidden** |
| Opening hours | `shop.hours` | **placeholder** |
| Delivery options and prices | `shop.delivery` | **example** |
| Warranty on pre-owned (months, 0 hides it) | `shop.warrantyMonths` | **example: 3** |
| Products, prices and stock | `products` | **examples** |
| Sell and swap values | `tradein.models` | **examples** |
| How fast repair prices come back | `repairs.quoteTime` | "the same day" |

**All prices are rough examples converted to Naira.** Put in real prices before sharing.

Showroom's three full-screen devices are set at the top of `js/showroom.js` (`FEATURED`).

## Check the wording matches how you work

These are written as fact on the sites. Change or delete anything that isn't true:

- No payment online. Customers pay when they collect, or before delivery.
- Repairs go to a partner technician. You send the price first, and nothing is done without a yes.
- Pre-owned devices are checked: signed out of iCloud/Google, not blacklisted, not on finance, unlocked.
- People selling to you bring ID. Every device gets wiped.
- Grades A and B, and battery health shown on pre-owned devices.

## How messages reach you

There's no card payment and no server. Every button opens WhatsApp with the message already typed (item, price, options, swap estimate or repair details), and the customer just presses send.

## Adding a product

Copy a product block in `js/data.js`, give it a new `id`, and edit it. `art` picks the drawing:
`phone`, `laptop`, `case`, `sleeve`, `charger`, `cable`, `buds`, `headphones`, `powerbank`, `glass`, `watch`, `carmount`.
For laptops, add `os: "mac"` or `os: "windows"`. The drawings recolour themselves from the `colours` list.

## Files

```
index.html          design chooser (replace with your pick)
counter.html        design 1   css/counter.css   js/counter.js
plain.html          design 2   css/plain.css
market.html         design 3   css/market.css    js/market.js
showroom.html       design 4   css/showroom.css  js/showroom.js
chat.html           design 5   css/chat.css      js/chat.js
js/data.js          shop settings and products (shared)
js/core.js          shared helpers for designs 2 to 5
js/art.js           SVG product drawings (shared)
assets/favicon.svg
```
