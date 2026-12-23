/* ==========================================================================
   BUDDHA THE PLUG: SHOP SETTINGS & CATALOGUE
   Saved by the admin page on 22/12/2026, 16:33:17.
   Easiest way to change things: run  python admin/server.py  and open
   http://localhost:5173/admin/  (only works on this computer).
   You can still edit this file by hand; keep it valid JavaScript.
   ========================================================================== */

window.BUDDAH = {
  "shop": {
    "name": "Buddha the Plug",
    "tagline": "Buy · Sell · Swap",
    "whatsapp": "2349018371235",
    "phoneDisplay": "+234 901 837 1235",
    "phoneLink": "+2349018371235",
    "email": "you@example.com",
    "instagram": "",
    "tiktok": "",
    "address": [
      "Shop address line 1",
      "Area",
      "City, State"
    ],
    "mapsLink": "https://maps.google.com/",
    "siteUrl": "https://www.buddhatheplug.com",
    "businessName": "Buddha the Plug",
    "street": "",
    "city": "",
    "state": "",
    "googleProfile": "",
    "reviewLink": "",
    "currency": {
      "code": "NGN",
      "locale": "en-NG"
    },
    "delivery": [
      {
        "id": "pickup",
        "label": "Collect from the shop",
        "price": 0,
        "note": "Usually ready same day"
      },
      {
        "id": "local",
        "label": "Local delivery",
        "price": 8000,
        "note": "Within town, 1-2 days"
      },
      {
        "id": "courier",
        "label": "Courier, nationwide",
        "price": 19000,
        "note": "Tracked, 2-4 days"
      }
    ],
    "hours": [
      null,
      [
        "09:00",
        "18:30"
      ],
      [
        "09:00",
        "18:30"
      ],
      [
        "09:00",
        "18:30"
      ],
      [
        "09:00",
        "18:30"
      ],
      [
        "09:00",
        "19:30"
      ],
      [
        "10:00",
        "17:00"
      ]
    ],
    "warrantyMonths": 3
  },
  "products": [
    {
      "id": "ip16pm",
      "name": "iPhone 16 Pro Max",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "square",
      "condition": "new",
      "price": 1920000,
      "stock": 3,
      "tag": "New in",
      "colours": [
        [
          "Desert Titanium",
          "#c7ad92"
        ],
        [
          "Black Titanium",
          "#3b3a38"
        ],
        [
          "Natural Titanium",
          "#bfb8ad"
        ],
        [
          "White Titanium",
          "#ece9e2"
        ]
      ],
      "options": [
        {
          "label": "256GB",
          "add": 0
        },
        {
          "label": "512GB",
          "add": 320000
        },
        {
          "label": "1TB",
          "add": 640000
        }
      ],
      "blurb": "6.9\" display, A18 Pro, the biggest battery Apple has put in an iPhone. Sealed box."
    },
    {
      "id": "ip15",
      "name": "iPhone 15",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "duo",
      "condition": "new",
      "price": 1120000,
      "stock": 6,
      "colours": [
        [
          "Blue",
          "#c9d7e3"
        ],
        [
          "Black",
          "#2b2d30"
        ],
        [
          "Pink",
          "#f1d4d6"
        ],
        [
          "Green",
          "#d5e2cf"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 160000
        }
      ],
      "blurb": "6.1\" display, USB-C, 48MP main camera. Sealed box."
    },
    {
      "id": "ip14pro",
      "name": "iPhone 14 Pro",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "square",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 91,
      "price": 940000,
      "stock": 2,
      "colours": [
        [
          "Deep Purple",
          "#4b4257"
        ],
        [
          "Space Black",
          "#2a2a2c"
        ],
        [
          "Gold",
          "#e8dcc2"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 112000
        }
      ],
      "blurb": "Grade A, barely a mark. Checked, wiped and unlocked to all networks."
    },
    {
      "id": "ip13",
      "name": "iPhone 13",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "duo",
      "condition": "pre-owned",
      "grade": "B",
      "battery": 87,
      "price": 560000,
      "stock": 4,
      "tag": "Best value",
      "colours": [
        [
          "Red",
          "#b3262e"
        ],
        [
          "Midnight",
          "#232a33"
        ],
        [
          "Starlight",
          "#ece6dc"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 80000
        }
      ],
      "blurb": "Grade B, light wear on the frame, screen is clean."
    },
    {
      "id": "ip12",
      "name": "iPhone 12",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "duo",
      "condition": "pre-owned",
      "grade": "B",
      "battery": 84,
      "price": 400000,
      "stock": 5,
      "colours": [
        [
          "Blue",
          "#2f4c6b"
        ],
        [
          "White",
          "#eceae6"
        ],
        [
          "Green",
          "#cfe1cf"
        ]
      ],
      "options": [
        {
          "label": "64GB",
          "add": 0
        },
        {
          "label": "128GB",
          "add": 48000
        }
      ],
      "blurb": "Still a great everyday iPhone. 5G, OLED screen, fast enough for anything."
    },
    {
      "id": "ip11",
      "name": "iPhone 11",
      "brand": "Apple",
      "category": "phones",
      "art": "phone",
      "camera": "duo",
      "condition": "pre-owned",
      "grade": "B",
      "battery": 82,
      "price": 285000,
      "stock": 6,
      "colours": [
        [
          "Purple",
          "#d8cfe6"
        ],
        [
          "Black",
          "#2a2b2d"
        ],
        [
          "Yellow",
          "#f4e3a1"
        ]
      ],
      "options": [
        {
          "label": "64GB",
          "add": 0
        },
        {
          "label": "128GB",
          "add": 40000
        }
      ],
      "blurb": "The budget iPhone that refuses to die. Perfect first phone."
    },
    {
      "id": "s24u",
      "name": "Galaxy S24 Ultra",
      "brand": "Samsung",
      "category": "phones",
      "art": "phone",
      "camera": "column",
      "condition": "new",
      "price": 1760000,
      "stock": 2,
      "colours": [
        [
          "Titanium Gray",
          "#8d8c88"
        ],
        [
          "Titanium Black",
          "#2b2b2c"
        ],
        [
          "Titanium Violet",
          "#4f4a5c"
        ]
      ],
      "options": [
        {
          "label": "256GB",
          "add": 0
        },
        {
          "label": "512GB",
          "add": 192000
        }
      ],
      "blurb": "S Pen built in, 200MP camera, 100× zoom. Sealed box."
    },
    {
      "id": "s24",
      "name": "Galaxy S24",
      "brand": "Samsung",
      "category": "phones",
      "art": "phone",
      "camera": "column",
      "condition": "new",
      "price": 1200000,
      "stock": 5,
      "colours": [
        [
          "Amber Yellow",
          "#ecd9a4"
        ],
        [
          "Onyx Black",
          "#24262a"
        ],
        [
          "Marble Grey",
          "#c9cacb"
        ],
        [
          "Cobalt Violet",
          "#8a86b8"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 96000
        }
      ],
      "blurb": "Compact flagship, 6.2\" 120Hz screen, seven years of updates."
    },
    {
      "id": "a55",
      "name": "Galaxy A55",
      "brand": "Samsung",
      "category": "phones",
      "art": "phone",
      "camera": "column",
      "condition": "new",
      "price": 640000,
      "stock": 9,
      "colours": [
        [
          "Navy",
          "#2d3a52"
        ],
        [
          "Ice Blue",
          "#cfe0ee"
        ],
        [
          "Lilac",
          "#d9cfe6"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 80000
        }
      ],
      "blurb": "The sensible one. Big battery, metal frame, water resistant."
    },
    {
      "id": "s22u",
      "name": "Galaxy S22 Ultra",
      "brand": "Samsung",
      "category": "phones",
      "art": "phone",
      "camera": "column",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 89,
      "price": 735000,
      "stock": 1,
      "colours": [
        [
          "Phantom Black",
          "#1f2021"
        ],
        [
          "Burgundy",
          "#5a1f2a"
        ]
      ],
      "options": [
        {
          "label": "256GB",
          "add": 0
        }
      ],
      "blurb": "S Pen included. 100× zoom. Clean screen, always kept in a case."
    },
    {
      "id": "px8",
      "name": "Pixel 8",
      "brand": "Google",
      "category": "phones",
      "art": "phone",
      "camera": "visor",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 94,
      "price": 620000,
      "stock": 3,
      "colours": [
        [
          "Hazel",
          "#a8ad9a"
        ],
        [
          "Obsidian",
          "#2b2b2b"
        ],
        [
          "Rose",
          "#e9c8c0"
        ]
      ],
      "options": [
        {
          "label": "128GB",
          "add": 0
        },
        {
          "label": "256GB",
          "add": 96000
        }
      ],
      "blurb": "Clean Android and a brilliant point-and-shoot camera."
    },
    {
      "id": "rn13",
      "name": "Redmi Note 13 Pro",
      "brand": "Xiaomi",
      "category": "phones",
      "art": "phone",
      "camera": "square",
      "condition": "new",
      "price": 480000,
      "stock": 8,
      "colours": [
        [
          "Midnight Black",
          "#222326"
        ],
        [
          "Aurora Purple",
          "#9b8ac4"
        ],
        [
          "Ocean Teal",
          "#3e7b7a"
        ]
      ],
      "options": [
        {
          "label": "256GB",
          "add": 0
        },
        {
          "label": "512GB",
          "add": 64000
        }
      ],
      "blurb": "200MP camera and fast charging at a price that makes sense."
    },
    {
      "id": "op12",
      "name": "OnePlus 12",
      "brand": "OnePlus",
      "category": "phones",
      "art": "phone",
      "camera": "square",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 96,
      "price": 845000,
      "stock": 1,
      "colours": [
        [
          "Flowy Emerald",
          "#2f5a4b"
        ],
        [
          "Silky Black",
          "#1d1d1f"
        ]
      ],
      "blurb": "Charges from flat to full in under half an hour."
    },
    {
      "id": "mba-m3",
      "name": "MacBook Air 13\" M3",
      "brand": "Apple",
      "category": "laptops",
      "art": "laptop",
      "os": "mac",
      "condition": "new",
      "price": 1680000,
      "stock": 3,
      "tag": "New in",
      "colours": [
        [
          "Midnight",
          "#2e3440"
        ],
        [
          "Starlight",
          "#e3dccf"
        ],
        [
          "Space Grey",
          "#7d7e80"
        ],
        [
          "Silver",
          "#dcdddf"
        ]
      ],
      "options": [
        {
          "label": "8GB / 256GB",
          "add": 0
        },
        {
          "label": "16GB / 512GB",
          "add": 640000
        }
      ],
      "specs": "M3 chip · 18 hr battery",
      "blurb": "Silent (no fan), light, and lasts all day. The laptop most people should buy."
    },
    {
      "id": "mbp14",
      "name": "MacBook Pro 14\" M3 Pro",
      "brand": "Apple",
      "category": "laptops",
      "art": "laptop",
      "os": "mac",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 95,
      "price": 2400000,
      "stock": 1,
      "colours": [
        [
          "Space Black",
          "#2a2a2c"
        ],
        [
          "Silver",
          "#dcdddf"
        ]
      ],
      "options": [
        {
          "label": "18GB / 512GB",
          "add": 0
        }
      ],
      "specs": "M3 Pro · 120Hz XDR screen",
      "blurb": "For editing, music and code. Barely used, low cycle count."
    },
    {
      "id": "mba-m1",
      "name": "MacBook Air M1",
      "brand": "Apple",
      "category": "laptops",
      "art": "laptop",
      "os": "mac",
      "condition": "pre-owned",
      "grade": "B",
      "battery": 86,
      "price": 880000,
      "stock": 4,
      "tag": "Best value",
      "colours": [
        [
          "Space Grey",
          "#7d7e80"
        ],
        [
          "Gold",
          "#e4cdb4"
        ],
        [
          "Silver",
          "#dcdddf"
        ]
      ],
      "options": [
        {
          "label": "8GB / 256GB",
          "add": 0
        },
        {
          "label": "16GB / 512GB",
          "add": 290000
        }
      ],
      "specs": "M1 · 8-core · 13.3\"",
      "blurb": "Still fast. The cheapest way into a Mac that'll last years."
    },
    {
      "id": "xps13",
      "name": "Dell XPS 13",
      "brand": "Dell",
      "category": "laptops",
      "art": "laptop",
      "os": "windows",
      "condition": "pre-owned",
      "grade": "A",
      "battery": 90,
      "price": 1040000,
      "stock": 2,
      "colours": [
        [
          "Platinum",
          "#cfd1d4"
        ],
        [
          "Graphite",
          "#3a3c40"
        ]
      ],
      "options": [
        {
          "label": "16GB / 512GB",
          "add": 0
        }
      ],
      "specs": "Core i7 · 13.4\" · Windows 11",
      "blurb": "Tiny, sharp screen, great keyboard. A business laptop that doesn't look like one."
    },
    {
      "id": "tp-e14",
      "name": "ThinkPad E14",
      "brand": "Lenovo",
      "category": "laptops",
      "art": "laptop",
      "os": "windows",
      "condition": "pre-owned",
      "grade": "B",
      "battery": 83,
      "price": 605000,
      "stock": 5,
      "colours": [
        [
          "Black",
          "#1f2022"
        ]
      ],
      "options": [
        {
          "label": "8GB / 256GB",
          "add": 0
        },
        {
          "label": "16GB / 512GB",
          "add": 128000
        }
      ],
      "specs": "Ryzen 5 · 14\" · Windows 11",
      "blurb": "Built for school and office. Tough, easy keyboard, all the ports you need."
    },
    {
      "id": "hp-15",
      "name": "HP Laptop 15",
      "brand": "HP",
      "category": "laptops",
      "art": "laptop",
      "os": "windows",
      "condition": "new",
      "price": 720000,
      "stock": 6,
      "colours": [
        [
          "Natural Silver",
          "#c8cacd"
        ],
        [
          "Jet Black",
          "#232427"
        ]
      ],
      "options": [
        {
          "label": "8GB / 512GB",
          "add": 0
        },
        {
          "label": "16GB / 512GB",
          "add": 112000
        }
      ],
      "specs": "Core i5 · 15.6\" · Windows 11",
      "blurb": "Big screen and number pad for homework, spreadsheets and Netflix."
    },
    {
      "id": "case-clear",
      "name": "Clear Magnetic Case",
      "brand": "Buddha the Plug",
      "category": "cases",
      "art": "case",
      "camera": "duo",
      "condition": "new",
      "price": 30000,
      "stock": 40,
      "tag": "Bestseller",
      "colours": [
        [
          "Clear",
          "#e9eef2"
        ]
      ],
      "options": [
        {
          "label": "iPhone 16 range",
          "add": 0
        },
        {
          "label": "iPhone 15 range",
          "add": 0
        },
        {
          "label": "iPhone 14 range",
          "add": 0
        },
        {
          "label": "iPhone 13 range",
          "add": 0
        }
      ],
      "blurb": "Magnets built in, raised lip around the camera, slow to yellow."
    },
    {
      "id": "case-silicone",
      "name": "Soft Silicone Case",
      "brand": "Buddha the Plug",
      "category": "cases",
      "art": "case",
      "camera": "square",
      "condition": "new",
      "price": 24000,
      "stock": 55,
      "colours": [
        [
          "Clay",
          "#c4643f"
        ],
        [
          "Sage",
          "#9aab8e"
        ],
        [
          "Ink",
          "#25272b"
        ],
        [
          "Butter",
          "#efd98c"
        ],
        [
          "Sky",
          "#a9c6dd"
        ]
      ],
      "options": [
        {
          "label": "iPhone",
          "add": 0
        },
        {
          "label": "Samsung",
          "add": 0
        },
        {
          "label": "Pixel",
          "add": 0
        },
        {
          "label": "Redmi",
          "add": 0
        }
      ],
      "blurb": "Grippy, microfibre lined. Tell us your exact model when you order."
    },
    {
      "id": "case-rugged",
      "name": "Rugged Armour Case",
      "brand": "Buddha the Plug",
      "category": "cases",
      "art": "case",
      "camera": "column",
      "condition": "new",
      "price": 46000,
      "stock": 18,
      "colours": [
        [
          "Black",
          "#1e1f21"
        ],
        [
          "Olive",
          "#5b6146"
        ]
      ],
      "options": [
        {
          "label": "Samsung",
          "add": 0
        },
        {
          "label": "iPhone",
          "add": 0
        }
      ],
      "blurb": "Built for building sites and school bags. Kickstand built in."
    },
    {
      "id": "sleeve",
      "name": "Laptop Sleeve",
      "brand": "Buddha the Plug",
      "category": "cases",
      "art": "sleeve",
      "condition": "new",
      "price": 40000,
      "stock": 12,
      "colours": [
        [
          "Charcoal",
          "#3a3b3e"
        ],
        [
          "Camel",
          "#b48a5e"
        ],
        [
          "Navy",
          "#2a3550"
        ]
      ],
      "options": [
        {
          "label": "13-14\"",
          "add": 0
        },
        {
          "label": "15-16\"",
          "add": 8000
        }
      ],
      "blurb": "Padded felt sleeve with a front pocket for the charger."
    },
    {
      "id": "chg-20",
      "name": "20W USB-C Fast Charger",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "charger",
      "condition": "new",
      "price": 22000,
      "stock": 70,
      "colours": [
        [
          "White",
          "#f4f4f2"
        ],
        [
          "Black",
          "#202124"
        ]
      ],
      "blurb": "Charges an iPhone 0-50% in around 30 minutes. Safety certified."
    },
    {
      "id": "chg-65",
      "name": "65W GaN Dual Charger",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "charger",
      "condition": "new",
      "price": 62000,
      "stock": 22,
      "tag": "Does laptops",
      "colours": [
        [
          "Graphite",
          "#3a3c40"
        ],
        [
          "White",
          "#f4f4f2"
        ]
      ],
      "blurb": "One plug for phone and laptop, MacBook included."
    },
    {
      "id": "cable-braided",
      "name": "Braided USB-C Cable",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "cable",
      "condition": "new",
      "price": 14500,
      "stock": 120,
      "colours": [
        [
          "Charcoal",
          "#2f3134"
        ],
        [
          "Sand",
          "#d9ccb3"
        ],
        [
          "Rust",
          "#b65a34"
        ]
      ],
      "options": [
        {
          "label": "1 m",
          "add": 0
        },
        {
          "label": "2 m",
          "add": 5000
        },
        {
          "label": "C to Lightning 1 m",
          "add": 3000
        }
      ],
      "blurb": "Thick braided cable that doesn't fray at the end after a month."
    },
    {
      "id": "pb-10k",
      "name": "10,000mAh Slim Power Bank",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "powerbank",
      "condition": "new",
      "price": 46000,
      "stock": 25,
      "colours": [
        [
          "Black",
          "#232427"
        ],
        [
          "Stone",
          "#d8d3c8"
        ]
      ],
      "blurb": "About two full phone charges. Fits a jeans pocket."
    },
    {
      "id": "pb-20k",
      "name": "20,000mAh Power Bank",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "powerbank",
      "condition": "new",
      "price": 72000,
      "stock": 10,
      "colours": [
        [
          "Graphite",
          "#3a3c40"
        ],
        [
          "White",
          "#ecebe7"
        ]
      ],
      "blurb": "Four phone charges or a top-up for a laptop. For travel and power cuts."
    },
    {
      "id": "car-mount",
      "name": "Magnetic Car Mount",
      "brand": "Buddha the Plug",
      "category": "charging",
      "art": "carmount",
      "condition": "new",
      "price": 35000,
      "stock": 14,
      "colours": [
        [
          "Black",
          "#1f2022"
        ]
      ],
      "blurb": "Clips onto the air vent and holds tight over bumps."
    },
    {
      "id": "buds-pro",
      "name": "Buds Pro ANC",
      "brand": "Buddha the Plug",
      "category": "audio",
      "art": "buds",
      "condition": "new",
      "price": 94000,
      "stock": 16,
      "tag": "Staff pick",
      "colours": [
        [
          "White",
          "#f2f2ef"
        ],
        [
          "Black",
          "#222326"
        ]
      ],
      "blurb": "Noise cancelling for the bus. 7 h per charge, 28 h with the case."
    },
    {
      "id": "buds-lite",
      "name": "Buds Lite",
      "brand": "Buddha the Plug",
      "category": "audio",
      "art": "buds",
      "condition": "new",
      "price": 40000,
      "stock": 30,
      "colours": [
        [
          "White",
          "#f2f2ef"
        ],
        [
          "Mint",
          "#bfe0cf"
        ],
        [
          "Black",
          "#222326"
        ]
      ],
      "blurb": "Everyday wireless earbuds with a decent mic for calls."
    },
    {
      "id": "hp-over",
      "name": "Over-ear Headphones",
      "brand": "Buddha the Plug",
      "category": "audio",
      "art": "headphones",
      "condition": "new",
      "price": 126000,
      "stock": 7,
      "colours": [
        [
          "Black",
          "#232427"
        ],
        [
          "Cream",
          "#ece3cf"
        ]
      ],
      "blurb": "Folding, padded, 40 h battery. Wired mode for flights."
    },
    {
      "id": "glass-std",
      "name": "Tempered Glass",
      "brand": "Buddha the Plug",
      "category": "protection",
      "art": "glass",
      "condition": "new",
      "price": 19000,
      "stock": 200,
      "colours": [
        [
          "Clear",
          "#dfe9ee"
        ]
      ],
      "options": [
        {
          "label": "iPhone",
          "add": 0
        },
        {
          "label": "Samsung",
          "add": 0
        },
        {
          "label": "Pixel",
          "add": 0
        },
        {
          "label": "Redmi",
          "add": 0
        }
      ],
      "blurb": "Edge-to-edge 9H glass. Ask us and we'll put it on for you."
    },
    {
      "id": "glass-privacy",
      "name": "Privacy Glass",
      "brand": "Buddha the Plug",
      "category": "protection",
      "art": "glass",
      "condition": "new",
      "price": 29000,
      "stock": 60,
      "colours": [
        [
          "Tinted",
          "#4c5257"
        ]
      ],
      "options": [
        {
          "label": "iPhone",
          "add": 0
        },
        {
          "label": "Samsung",
          "add": 0
        }
      ],
      "blurb": "Screen goes dark from the side. For the train and nosy siblings."
    },
    {
      "id": "watch-fit",
      "name": "Fit Watch",
      "brand": "Buddha the Plug",
      "category": "wearables",
      "art": "watch",
      "condition": "new",
      "price": 78000,
      "stock": 11,
      "colours": [
        [
          "Black",
          "#1f2022"
        ],
        [
          "Rose",
          "#e4c2bd"
        ],
        [
          "Moss",
          "#6c7a5c"
        ]
      ],
      "blurb": "Steps, heart rate, sleep and notifications. Works with iPhone and Android."
    }
  ],
  "repairs": {
    "quoteTime": "the same day",
    "devices": {
      "iPhone": [
        "iPhone 16 range",
        "iPhone 15 range",
        "iPhone 14 range",
        "iPhone 13 range",
        "iPhone 12 range",
        "iPhone 11 or older"
      ],
      "Android": [
        "Samsung Galaxy S",
        "Samsung Galaxy A",
        "Samsung Z Flip / Fold",
        "Google Pixel",
        "Xiaomi / Redmi",
        "Tecno / Infinix / itel",
        "Other Android"
      ],
      "MacBook": [
        "MacBook Air",
        "MacBook Pro",
        "Older MacBook"
      ],
      "Laptop": [
        "Dell",
        "HP",
        "Lenovo",
        "Asus / Acer",
        "Other laptop"
      ]
    },
    "issues": [
      {
        "id": "screen",
        "label": "Cracked or dead screen"
      },
      {
        "id": "battery",
        "label": "Battery drains fast"
      },
      {
        "id": "port",
        "label": "Won't charge"
      },
      {
        "id": "back",
        "label": "Smashed back / body"
      },
      {
        "id": "camera",
        "label": "Camera problem"
      },
      {
        "id": "water",
        "label": "Water damage"
      },
      {
        "id": "speaker",
        "label": "Sound or mic"
      },
      {
        "id": "other",
        "label": "Something else"
      }
    ]
  },
  "tradein": {
    "models": [
      {
        "name": "iPhone 16 Pro Max",
        "value": 1310000
      },
      {
        "name": "iPhone 16 Pro",
        "value": 1150000
      },
      {
        "name": "iPhone 16",
        "value": 865000
      },
      {
        "name": "iPhone 15 Pro Max",
        "value": 1025000
      },
      {
        "name": "iPhone 15 Pro",
        "value": 895000
      },
      {
        "name": "iPhone 15",
        "value": 670000
      },
      {
        "name": "iPhone 14 Pro Max",
        "value": 750000
      },
      {
        "name": "iPhone 14 Pro",
        "value": 655000
      },
      {
        "name": "iPhone 14",
        "value": 480000
      },
      {
        "name": "iPhone 13 Pro",
        "value": 510000
      },
      {
        "name": "iPhone 13",
        "value": 370000
      },
      {
        "name": "iPhone 12",
        "value": 240000
      },
      {
        "name": "iPhone 11",
        "value": 160000
      },
      {
        "name": "Galaxy S24 Ultra",
        "value": 930000
      },
      {
        "name": "Galaxy S24",
        "value": 575000
      },
      {
        "name": "Galaxy S23 Ultra",
        "value": 655000
      },
      {
        "name": "Galaxy S23",
        "value": 400000
      },
      {
        "name": "Galaxy S22 Ultra",
        "value": 450000
      },
      {
        "name": "Galaxy A55",
        "value": 270000
      },
      {
        "name": "Pixel 8 Pro",
        "value": 575000
      },
      {
        "name": "Pixel 8",
        "value": 385000
      },
      {
        "name": "Redmi Note 13 Pro",
        "value": 192000
      },
      {
        "name": "MacBook Air M3",
        "value": 1120000
      },
      {
        "name": "MacBook Air M2",
        "value": 895000
      },
      {
        "name": "MacBook Air M1",
        "value": 610000
      },
      {
        "name": "MacBook Pro 14\" (M-series)",
        "value": 1520000
      },
      {
        "name": "Windows laptop (recent i5/i7)",
        "value": 400000
      }
    ],
    "storage": [
      {
        "label": "Base",
        "add": 0
      },
      {
        "label": "Next size up",
        "add": 64000
      },
      {
        "label": "Largest",
        "add": 144000
      }
    ],
    "conditions": [
      {
        "label": "Like new",
        "short": "As new",
        "mult": 1,
        "hint": "No marks you can see at arm's length."
      },
      {
        "label": "Good",
        "mult": 0.85,
        "hint": "Light scratches, nothing deep."
      },
      {
        "label": "Worn",
        "mult": 0.66,
        "hint": "Obvious scuffs or dents, all working."
      },
      {
        "label": "Cracked",
        "mult": 0.4,
        "hint": "Cracked screen or back, still powers on."
      },
      {
        "label": "Not working",
        "short": "Dead",
        "mult": 0.15,
        "hint": "Won't turn on, or a major fault."
      }
    ],
    "checks": [
      {
        "id": "box",
        "label": "Original box & charger",
        "add": 16000
      },
      {
        "id": "receipt",
        "label": "I have the receipt",
        "add": 5000
      },
      {
        "id": "battery",
        "label": "Battery health under 80%",
        "add": -40000
      },
      {
        "id": "faceid",
        "label": "Face ID / Touch ID not working",
        "add": -60000
      },
      {
        "id": "repaired",
        "label": "Screen or parts replaced before",
        "add": -30000
      }
    ],
    "swapBonus": 0
  }
};
