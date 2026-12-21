# LIKE SHOP — Netlify + Neon deploy

LIKE SHOP website (new premium design) + admin panel, Express backend, Neon Postgres.
Same 46 services / 18 platforms / prices as the LIKE SHOP Space.
Payments: bKash 01924792056 · Nagad/Rocket/Upay 01617443723 · WhatsApp 01617443723.

## Step-by-step (Arafat)
1. **GitHub:** github.com/new → repository name `likeshop-site` → **Private** → Create repository.
2. **Upload:** repo → Add file → Upload files → zip extract করে সব flat file select → Commit changes.
   - `netlify/functions/api.js` ফাইলটা আলাদা: repo → Add file → Create new file → নাম লিখুন `netlify/functions/api.js` → ভিতরের লেখা paste → Commit.
3. **Neon:** console.neon.tech → New project `likeshop` → Connect → connection string copy (কাউকে পাঠাবেন না).
4. **Netlify:** app.netlify.com → Add new site → Import an existing project → GitHub → `likeshop-site` select.
5. **Environment variables** (Deploy-এর আগে):
   - `DATABASE_URL` = Neon connection string (pooled, `-pooler` ওয়ালাটা ভালো)
   - `SESSION_SECRET` = নিজের বানানো লম্বা গোপন লেখা (কাউকে পাঠাবেন না, বদলাবেন না)
6. **Start building / Deploy** → ১–২ মিনিট পর public link পাবেন (যেমন `likeshop-site.netlify.app`).
7. Site খুললে **Make public** থাকলে চাপ দিন।
8. Admin: link-এর শেষে `/admin` → প্রথমবার নিজের PIN বসান (কাউকে পাঠাবেন না).
9. পরে নিজের domain কিনলে Netlify → Domain management → Add custom domain → DNS record বসালেই হবে।

## Notes
- `DATABASE_URL` ছাড়া data save হবে না (in-memory test mode)।
- Customer page-এ automated wording; order/fund confirm admin panel থেকে।
- Spelling ঠিক করা হয়েছে: "1M Instagram Video Views", "No Guarantee", "Google Ads Views"।
