# Buddha the Plug website

Buy, sell and swap phones, laptops and accessories. A black and white online shop with full-colour product pictures and one accent colour (electric blue, `--pop` at the top of `css/counter.css`).

It's plain HTML, CSS and JavaScript, with nothing to build or install.

The site opens in light mode. The button in the header lets visitors switch to Dark, or to Automatic (follows their phone or computer setting), and it remembers their choice.

## See it on your computer

Run this inside this folder, then open http://localhost:5173

```
python -m http.server 5173
```

## Before it goes live: edit `js/data.js`

Everything you change day to day is in this one file. Look for `>>> EDIT`.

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

**All prices are rough examples.** Put in real prices before sharing the link.

## Check the wording matches how you work

These are written as fact on the site. Change or delete anything that isn't true:

- No payment online. Customers pay when they collect, or before delivery.
- Repairs go to a partner technician. You send the price first, and nothing is done without a yes.
- Pre-owned devices are checked: signed out of iCloud/Google, not blacklisted, not on finance, unlocked.
- People selling to you bring ID. Every device gets wiped.
- Grades A and B, and battery health shown on pre-owned devices.

## How orders reach you

There's no card payment and no server. Every button opens WhatsApp with the message already typed (basket, totals, delivery, swap estimate or repair details), and the customer just presses send.

## Adding a product

Copy a product block in `js/data.js`, give it a new `id`, and edit it. `art` picks the drawing:
`phone`, `laptop`, `case`, `sleeve`, `charger`, `cable`, `buds`, `headphones`, `powerbank`, `glass`, `watch`, `carmount`.
For laptops, add `os: "mac"` or `os: "windows"`. Products show in greyscale on the shop cards and in their real colours in the product pop-up.

## Putting it online (Vercel)

From this folder:

```
npx vercel login
npx vercel --prod
```

## Files

```
index.html          the page
css/counter.css     all styling
js/data.js          shop settings and products  <- edit this
js/counter.js       shop, basket, sell & swap, repairs
js/art.js           SVG product drawings
assets/favicon.svg
vercel.json         clean links on Vercel
```
