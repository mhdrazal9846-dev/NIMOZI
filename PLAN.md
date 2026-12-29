# Nimozi plan

## Run it in VS Code
1. Unzip nimozi.zip, then File > Open Folder and choose "nimozi".
2. Run `node .\dev-server.js` in the VS Code terminal.
3. Open the printed local URL on this computer, or the printed Wi-Fi URL on a phone on the same network.
4. On Android Chrome, use the browser menu > Add to Home screen. The phone shortcut works on local Wi-Fi; full PWA installation and offline support require HTTPS.

## Files
- index.html: page layout
- style.css: colours and animations (black and green colours at the top)
- script.js: products, cart, orders, admin

## Steps
1. Design: add your logo, product photos and real prices.
2. Pages: product details, sizes, colours, stock.
3. Database and login: Supabase (tables: products, orders, profiles). Allow admin actions only for the admin account, with database security rules. Never put a password in script.js.
4. Payments: Razorpay. Create and verify payments on a server, never only in the browser.
5. Publish: push to GitHub, then deploy on Vercel.
6. Mobile: the website includes a PWA manifest and service worker for secure HTTPS hosting.
7. Before launch: test on phones, add privacy, return and shipping pages.

## Current limits
Demo only. Data stays in one browser, login and payment are pretend, admin is open.

## Adding real photos
Make a folder "images" next to index.html. Name product photos 1.jpg to 8.jpg and banners hero1.jpg to hero3.jpg. Or upload product photos from the Admin dashboard.
Use your own photos or ones you have a licence for.
