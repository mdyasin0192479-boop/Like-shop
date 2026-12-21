// LIKE SHOP seed data — same 46-service catalog/prices as LIKE SHOP Space.
// Service tuple: [name, rateBDTper1000, minQty, maxQty, tiers[[minQty,discountPct]], note]
const T = [[10000,10],[30000,20],[50000,30]];
const platforms = [
  ["Facebook","facebook","#1877F2",[
    ["Facebook Page Followers (Real Quality)",100,1000,100000,T,""],
    ["Facebook Bangladesh Reactions",500,100,10000,T,""],
    ["Facebook Video Views",15,1000,1000000,T,""],
    ["Facebook Bangladesh Comments",5000,50,10000,T,""],
    ["Facebook Watch Time (1000 Minutes)",600,60000,100000,[],"Quantity = মোট মিনিট"],
    ["Facebook Bangladesh Followers",350,1000,20000,T,""],
    ["Facebook Bot Followers (Lifetime)",50,1000,1000000,[[10000,10]],""],
    ["Facebook Group Member (Real Profile)",60,100,100000,[[10000,10]],""],
    ["Facebook Bangladeshi Follower",100,100,20000,[],""],
    ["Facebook Bot Follower (No Guarantee)",27,1000,100000,[],""]]],
  ["Instagram","instagram","#E1306C",[
    ["Instagram Followers (Non Drop)",1500,100,100000,[],""],
    ["Instagram Likes",30,500,100000,[],""],
    ["Instagram Reels Views",20,500,5000000,[[1000000,96],[5000000,78]],""],
    ["Instagram Follower (No Refill)",150,100,100000,[],""],
    ["Instagram Follower (Australia)",1600,500,5000,[],""]]],
  ["YouTube","youtube","#FF0000",[
    ["YouTube Subscribers",3599,100,50000,[],""],
    ["YouTube Views",300,500,1000000,[],""],
    ["YouTube Watch Hours",2000,100,4000,[],"Quantity = মোট ঘণ্টা"],
    ["YouTube Google Ads Views (Monetizable)",150,1000,1000000,[[10000,10]],""],
    ["YouTube Subscriber (Bot, No Guarantee)",50,100,100000,[],""]]],
  ["TikTok","tiktok","#111111",[
    ["TikTok Followers",450,100,100000,[],""],["TikTok Likes",80,100,100000,[],""],
    ["TikTok Views",10,1000,1000000,[],""]]],
  ["LinkedIn","linkedin","#0A66C2",[
    ["LinkedIn Followers",2100,100,50000,[],""],["LinkedIn Post Likes",600,100,50000,[],""]]],
  ["X (Twitter)","x","#111111",[
    ["X Followers",2000,100,50000,[],""],["X Likes",400,100,50000,[],""],
    ["X Views",50,100,1000000,[],""]]],
  ["Telegram","telegram","#229ED9",[
    ["Telegram Channel Members",50,100,100000,[],""],["Telegram Post Views",20,1000,1000000,[],""]]],
  ["WhatsApp","whatsapp","#25D366",[
    ["WhatsApp Member (HQ)",550,100,10000,[],""],["WhatsApp Post Reaction",250,100,50000,[],""],
    ["WhatsApp Channel Member (Bot)",150,100,100000,[],""],["WhatsApp Poll Vote",750,100,50000,[],""]]],
  ["Spotify","spotify","#1DB954",[
    ["Spotify Plays",100,1000,1000000,[],""],["Spotify Followers",300,100,50000,[],""]]],
  ["Discord","discord","#5865F2",[["Discord Server Members",600,100,50000,[],""]]],
  ["Threads","threads","#111111",[["Threads Followers",400,100,100000,[],""]]],
  ["Snapchat","snapchat","#B8A600",[["Snapchat Followers",600,100,50000,[],""]]],
  ["Pinterest","pinterest","#E60023",[["Pinterest Followers",400,100,50000,[],""]]],
  ["Twitch","twitch","#9146FF",[["Twitch Followers",300,100,50000,[],""]]],
  ["SoundCloud","soundcloud","#FF5500",[["SoundCloud Plays",60,1000,1000000,[],""]]],
  ["Reddit","reddit","#FF4500",[
    ["Reddit Channel Subscriber",2500,100,10000,[],""],["Reddit Profile Follower",3000,100,10000,[],""]]],
  ["Quora","quora","#B92B27",[["Quora Followers",600,100,50000,[],""]]],
  ["Website Traffic","website-traffic","#FF6A00",[["Website Traffic",100,1000,1000000,[],""]]],
];
const payments = [
  ["bKash","01924792056","send_money"],["Nagad","01617443723","send_money"],
  ["Rocket","01617443723","send_money"],["Upay","01617443723","send_money"],
  ["Bank Transfer","","whatsapp_request"],["USDT","","whatsapp_request"],
];
const premium = [
  ["Weekly Special Offer","1M Instagram Video Views — ১০ লাখ Instagram ভিডিও ভিউয়ের স্পেশাল প্যাকেজ।","৳980","instagram"],
];
const faqs = [
  ["কিভাবে অর্ডার করবো?","প্ল্যাটফর্ম বেছে সার্ভিস সিলেক্ট করুন, পরিমাণ ও লিংক দিন, bKash/Nagad/Rocket/Upay বা Wallet-এ পেমেন্ট করে Transaction ID দিন। অর্ডার সাবমিট হলেই অটোমেটেড সার্ভিস শুরু হয়ে যাবে এবং receipt download করতে পারবেন।"],
  ["অর্ডার সম্পন্ন হতে কতক্ষণ লাগে?","অর্ডার সাবমিটের পর অটোমেটেড প্রসেসিং শুরু হয়। Order ID দিয়ে ট্র্যাকিংয়ে সব আপডেট দেখতে পারবেন।"],
  ["আমার পাসওয়ার্ড লাগবে কি?","না, কখনোই না। LIKE SHOP কোনো সার্ভিসের জন্যই আপনার পাসওয়ার্ড চায় না। শুধু পাবলিক পেজ/প্রোফাইল/পোস্টের লিংক দিলেই হবে।"],
  ["দাম কিভাবে হিসাব হয়?","প্রতিটি সার্ভিসের দাম প্রতি ১,০০০ (1K) হিসেবে দেওয়া আছে। পরিমাণ দিলেই মোট দাম অটোমেটিক হিসাব হয়ে দেখাবে, প্রযোজ্য ডিসকাউন্টসহ।"],
  ["সাপোর্ট কিভাবে পাবো?","WhatsApp-এ মেসেজ করুন: 01617443723। অর্ডার সংক্রান্ত প্রশ্নে Order ID পাঠালে দ্রুত সাহায্য করা যাবে।"],
];
const settings = {
  brand_name:"LIKE SHOP", tagline:"Social Media Services", website:"",
  whatsapp:"01617443723", telegram:"", email:"", support:"24/7 Support",
  hero_headline:"আপনার ব্র্যান্ডের গ্রোথ, এখন শপিংয়ের মতো সহজ",
  hero_subtext:"", hero_cta_text:"অর্ডার করুন", hero_cta2_text:"সার্ভিস দেখুন",
  announcement:"", announcement_on:"0", offer_price_label:"",
  footer_text:"", theme_accent:"pink", fund_fee_pct:"0", bell_auto_open_seconds:"3",
  chatbot_greeting:"আসসালামু আলাইকুম! আমি LIKE SHOP-এর সহকারী 🤖 অর্ডার, দাম বা পেমেন্ট নিয়ে যেকোনো প্রশ্ন করুন — চাইলে আমি নিজেই আপনার অর্ডার করে দিতে পারি।",
  chatbot_bubble_text:"Order korte help lagbe?",
  facebook_url:"", instagram_url:"", youtube_url:"", tiktok_url:"",
  show_hero:"1", show_platforms:"1", show_live_orders:"1", show_how:"1",
  show_premium:"1", show_faq:"1", show_reviews:"1", show_bell:"1", show_chatbot:"1",
};
module.exports = { platforms, payments, premium, faqs, settings };
