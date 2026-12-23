# Buddha the Plug website

Buy, sell and swap phones, laptops and accessories. A black and white online shop with full-colour product pictures and one accent colour (blue, `--pop` at the top of `css/counter.css`).

It's plain HTML, CSS and JavaScript, with nothing to build or install. The site opens in light mode; visitors can switch to Dark or Automatic with the button in the header.

## Start it on your computer (shop + admin)

Run this inside this folder:

```
python admin/server.py
```

- Shop: http://localhost:5173
- Admin: http://localhost:5173/admin/

Press **Ctrl + C** in that window to stop it.

## The admin

Use it to add, edit, copy and delete products, change prices and stock, upload photos, and edit shop details (WhatsApp, phone, address, hours, delivery prices, warranty).

1. Start the server (above) and open the admin.
2. Make your changes. Price and stock can be edited straight in the list.
3. Press **Save changes** (or Ctrl + S). The shop updates immediately on this computer, and a backup of the old product file is kept in `backups/`.
4. Put it online: `npx vercel --prod`.

**Photos:** add photos from the product's Edit window. They're shrunk automatically so the site stays fast, saved in `assets/products/`, and replace the drawing on the shop. The first photo is the main one. If photos are on your phone, send them to the computer first (WhatsApp Web, Google Drive, email or a cable).

**Who can use it:** only someone at this computer. The server only accepts connections from this computer, and the `admin` folder is never uploaded to Vercel (see `.vercelignore`), so the live website has no admin page anyone could find.

**If the server isn't running,** the admin still opens but works in offline mode: Save downloads a new `data.js` (put it in the `js` folder) and photos download for the `assets/products` folder.

### Later: an online admin

When you want to update products from a phone, the next step is **Supabase** (free plan): a real login for your brother's email only, photo storage, and instant updates on the live site. Orders stay on WhatsApp, so no payment system is needed. You'll create the Supabase account; the site design stays the same.

## Pages

| Page | What it's for |
|---|---|
| `index.html` | The shop: products, bag, sell & swap, repairs, visit, FAQ |
| `product.html?id=…` | A full page for each product: gallery, options, add to bag, order on WhatsApp, specs, what's in the box, related products |
| `about.html` | Who you are, what you do, how pre-owned devices are checked |
| `policies.html` | Delivery, payment, returns, warranty, selling to us, privacy |
| `404.html` | Shown on Vercel when a link is broken or a product is gone |

**Product links:** each product has its own page, e.g. `https://your-site.vercel.app/product?id=ip13`. The **Share** button on it (and in the shop pop-up) shares or copies that link for WhatsApp status, DMs and Instagram. Fill in **Specifications** and **What's in the box** for each product in the admin; they appear on its page.

**Home-screen app:** on a phone, "Add to Home Screen" installs the site with the Buddha icon (`site.webmanifest`, `assets/icon-*.png`).

## Google (SEO)

Every time you press **Save** in the admin, dmin/build.js rebuilds the pages Google reads:

- /p/<product>: one page per product, e.g. https://www.buddhatheplug.com/p/iphone-14-pro
- category pages: /iphones, /samsung-phones, /android-phones, /pre-owned-phones, /new-phones, /macbooks, /laptops, /phone-accessories, /chargers-power-banks, /phone-cases (a category only appears once it has 2+ items in stock)
- /catalog (everything, with search and filters) and /sell-or-swap
- sitemap.xml, 
obots.txt, and the homepage's title, description and business info for Google

Run it by hand any time with 
ode admin/build.js. Then deploy.

**Admin → Shop details → Google & search:** fill in the business name, street, city and state **exactly as on your Google Business Profile**, plus the profile link and review link. City names then appear in page titles ("iPhones for sale in Ikeja"), and the homepage tells Google your shop's address and hours.

**After deploying:** in Google Search Console, go to Sitemaps and submit sitemap.xml, then use URL inspection → Request indexing on the homepage. Only submit the sitemap once real products and prices are in; right now the products are examples.

About and Policies stay hidden from Google (
oindex) until their blue dashed boxes are replaced; the builder switches them on automatically.

Product pages only get Google's product snippets (price and stock in results) once they have real photos.

## Phone guides & comparisons

`node admin/build.js` (and every admin Save) also builds:

- `/guides`: every iPhone since the original 2007 model, Samsung Galaxy S (S10 onwards), Z Fold, Z Flip, A and Note, and every Apple silicon MacBook (M1 2020 to the 2026 OLED Pro), with scores
- `/guides/<model>`: full specs, our score, pre-owned buying checks, storage advice, updates, FAQs, and WhatsApp/Call buttons ("do you have it, or can you get it?"). If a shop product has the same name, the guide shows it with its price.
- `/compare/<a>-vs-<b>-vs-<c>`: side-by-side specs and scores (the list is at the top of `admin/guides.js`)
- `/compare`: the pick-your-own compare tool. Visitors choose any 2 to 4 phones (iPhone and Galaxy can be mixed; the page then shows no "winner", because scores are per brand) or 2 to 4 MacBooks. The choice is kept in the address (`/compare?d=iphone-13,galaxy-s23`) so it can be shared. It reads `js/guides-data.js`, which the build writes; never edit that file by hand.
- `/guides/how-we-score`: the scoring formulas

Specs live in `admin/devices/iphone.js` (Apple's tech specs) `admin/devices/samsung.js` (Samsung announcements, spec tables and update policy) and `admin/devices/macbook.js` (Apple tech specs). Scores are per brand: iPhones against iPhones, Galaxies against Galaxies, MacBooks against MacBooks (MacBooks score memory & storage instead of camera). A comparison must stay within one brand, or the build stops with an error. If a spec is unknown, leave the field out and the page skips that row. Older iPhones carry `finalOS` (the last iOS Apple released for them) and `net` (2G, 3G or 4G LTE); with `finalOS` set, the page says updates have stopped, scores updates 0, and says whether WhatsApp still runs (it needs iOS 15.5 or later since 30 November 2026). Galaxies whose updates have ended use `support: { ended: "April 2025" }` (or `ended: true` if the month isn't known). A new chip needs a performance number in `A_CHIP` / `G_CHIP`, or the build stops and names it. To add a phone, copy a block, fill it in from the maker's official spec page, and Save. Pictures are the site's own drawings, not manufacturer photos (those are copyrighted).

## Valuation & repairs (admin tab)

Edit the devices you buy and their values, storage extras, condition levels (% of value), the tick-boxes (box, receipt, Face ID, past repairs… each adds or takes off an amount), the swap bonus, how fast you quote repairs, the repair device groups and models, and the problems customers can pick.

## Before it goes live

**Fill in (admin → Shop details):** address, Google Maps link, opening hours, email, Instagram/TikTok, delivery prices, warranty months.

**Replace the example products and prices** (admin → Products).

**Finish the two blue dashed boxes** on the pages (they show on the site until replaced):
- `about.html`: "Our story", a few real sentences about the business.
- `policies.html`: "Returns & refunds", your actual returns rule (how many days, condition).

**Check the wording matches how you work.** These are written as fact:
- No payment online. Customers pay when they collect, or by transfer before delivery.
- Repairs go to a partner technician. You send the price first, and nothing is done without a yes.
- Pre-owned devices are checked: signed out of iCloud/Google, not blacklisted, not on finance, unlocked, wiped.
- People selling to you bring ID.
- Warranty covers faults that appear on their own, not drops or water.
- Privacy section: no accounts; bag and settings stay in the visitor's browser; fonts load from Google.

## Putting it online (Vercel)

From this folder:

```
npx vercel login
npx vercel --prod
```

Run `npx vercel --prod` again after every Save in the admin.

## Files

```
index.html, about.html, policies.html, 404.html   the pages
css/counter.css     all styling
js/data.js          shop settings and products (the admin saves this)
js/counter.js       the shop: products, bag, sell & swap, repairs
js/page.js          shared header/footer for About, Policies, 404
js/art.js           product drawings (used when a product has no photos)
assets/             logo, icons, assets/products/ = product photos
admin/              admin page + local server   (never uploaded)
backups/            old copies of data.js       (never uploaded)
vercel.json         clean links on Vercel
```
