# T&T Room Scan – LiDAR iPhone app for Tyne & Tees Painting

Scan a room with the iPhone's LiDAR sensor and get:

- wall area (doors and windows taken off) and ceiling area in m²
- paint needed in litres, for 1–5 coats, with suggested 5 L / 2.5 L tins
- trim lengths: skirting, door frames, window trim
- price at £5.50 per m² of walls + ceiling (optional skirting at £5.50/m)
- a "Send to website" button that saves the scan to Admin → Room scans

Every number can be adjusted by hand after the scan, and there's a
"Enter measurements by hand" option for phones without LiDAR.

## What you need

- An iPhone 12 Pro or newer **Pro** model, or an iPad Pro, on iOS 17 or later
- An Apple Developer account (£79/year) – https://developer.apple.com/programs/
- A Mac with Xcode to build it (or a cloud Mac service such as Codemagic)

## 1. Switch it on in the website

1. Make a long random key: open Terminal and run `openssl rand -hex 32`
   (or use any password generator, 40+ characters).
2. Vercel → your project → Settings → Environment Variables → add
   `SCAN_APP_KEY` = that key. Redeploy.
3. Supabase → SQL Editor → paste and run
   `supabase/migrations/20261217180000_room_scans.sql`.

## 2. Build the app (on a Mac)

```
brew install xcodegen
cd TyneTeesScan
xcodegen
open TyneTeesScan.xcodeproj
```

In Xcode: click the project → Signing & Capabilities → choose your Team.
Plug in your iPhone, choose it at the top, press ▶ Run.

To install it without a cable, or keep it working past 7 days, use
Product → Archive → Distribute → TestFlight. Internal TestFlight testing
for your own phone doesn't need App Store review.

## 3. First run

Tap the gear icon → enter your website address and the same `SCAN_APP_KEY`
→ Save. Then "Scan a room", walk slowly round, tap Done, then Get quote.

## Accuracy

RoomPlan is usually within a few centimetres per wall, but it can miss
alcoves, curved walls, built-in wardrobes and sloped ceilings. Check the
numbers before giving a customer a price. Paint uses 12 m² per litre per
coat plus 10% – change `Pricing` in `Sources/Quote.swift` **and**
`src/lib/room-scan.ts` on the website if your paint differs.
