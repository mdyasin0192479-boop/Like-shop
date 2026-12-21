// LIKE SHOP standalone frontend (no build step).
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tk = n => "৳" + Number(n || 0).toLocaleString("en-IN");
const ago = iso => { const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 90) return "এইমাত্র"; if (s < 3600) return Math.floor(s/60) + " মিনিট আগে";
  if (s < 86400) return Math.floor(s/3600) + " ঘণ্টা আগে"; return Math.floor(s/86400) + " দিন আগে"; };
const statusBn = { pending:"পেমেন্ট যাচাই চলছে", confirmed:"অর্ডার কনফার্ম হয়েছে · কাজ চলছে",
  processing:"কাজ চলছে", completed:"সম্পন্ন", cancelled:"বাতিল", approved:"Approved", rejected:"Rejected" };
const badgeCls = s => s==="completed"||s==="confirmed"||s==="approved" ? "green" : s==="cancelled"||s==="rejected" ? "red" : s==="processing" ? "blue" : "";
async function api(path, body) {
  const r = await fetch(path, body ? { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Error");
  return d;
}
let H = null, CAT = null, ME = null, view = "home", arcIdx = 0, arcTimer = null;
let order = {}, showAllPlatforms = false, bellSeen = false, deferredInstall = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
const S = () => H.settings;
const wa = txt => `https://wa.me/880${String(S().whatsapp).replace(/^0/,"")}?text=${encodeURIComponent(txt||"আসসালামু আলাইকুম, LIKE SHOP থেকে সার্ভিস নিতে চাই।")}`;
function priceFor(svc, qty){ let pct=0; for(const t of svc.tiers||[]) if(qty>=t.minQty) pct=Math.max(pct,t.discountPct);
  return { amount: Math.round(svc.rate*qty/1000*(1-pct/100)), pct }; }
const ICON_PATHS={"facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "instagram": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077", "youtube": "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z", "tiktok": "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z", "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z", "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z", "whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "spotify": "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z", "discord": "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z", "threads": "M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z", "snapchat": "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z", "pinterest": "M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z", "twitch": "M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z", "soundcloud": "M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z", "reddit": "M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z", "quora": "M7.3799.9483A11.9628 11.9628 0 0 1 21.248 19.5397l2.4096 2.4225c.7322.7362.21 1.9905-.8272 1.9905l-10.7105.01a12.52 12.52 0 0 1-.304 0h-.02A11.9628 11.9628 0 0 1 7.3818.9503Zm7.3217 4.428a7.1717 7.1717 0 1 0-5.4873 13.2512 7.1717 7.1717 0 0 0 5.4883-13.2511Z", "website-traffic": "M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0zM1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29zm13.342 2.166a5.446 5.446 0 0 1 1.45 7.09l.002.001h-.002l-5.344 9.257c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364zM12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728Z", "linkedin": "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"};

const pIcon=(slug,size)=>`<svg viewBox="0 0 24 24" fill="currentColor" ${size?`width="${size}" height="${size}"`:""} aria-hidden="true"><path d="${ICON_PATHS[slug]||ICON_PATHS["website-traffic"]}"/></svg>`;
const PAY_STYLE={bKash:["#e2136e","b"],Nagad:["#ee4023","ন"],Rocket:["#8c3494","R"],Upay:["#f9b233","U"]};
const payIcon=n=>{const st=PAY_STYLE[n]||["#111",n[0]];return `<span class="pic" style="background:${st[0]}">${st[1]}</span>`;};
const initial = n => esc(String(n||"?").trim()[0].toUpperCase());

async function boot() {
  H = await api("/api/home");
  CAT = await api("/api/catalog");
  ME = (await api("/api/me")).customer;
  let vid = localStorage.getItem("lw_vid");
  if (!vid) { vid = Math.random().toString(36).slice(2); localStorage.setItem("lw_vid", vid); }
  api("/api/visit", { visitor: vid }).catch(()=>{});
  if (location.pathname.startsWith("/admin") || location.pathname.endsWith("admin.html") || location.hash === "#admin") view = "admin";
  render();
  if (location.hash.length > 1 && view === "home") setTimeout(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView(), 350);
  const secs = Number(S().bell_auto_open_seconds) || 3;
  if (S().show_bell !== "0" && view === "home")
    setTimeout(() => { if (!bellSeen && view === "home") openLivePanel(); }, secs * 1000);
  setInterval(() => { const b = $("#bellBtn"); if (b) { b.classList.remove("wiggle"); void b.offsetWidth; b.classList.add("wiggle"); } }, 6000);
}
function header() {
  return `<header><div class="hbar">
    <img class="logo" src="/logo.jpg" alt="LIKE SHOP">
    <div class="brand">${esc(S().brand_name)}<small>${esc(S().tagline)}</small></div>
    <div class="sp"></div>
    <a class="iconbtn" href="${wa()}" target="_blank" title="WhatsApp" style="color:#25d366">${pIcon("whatsapp")}</a>
    <button class="iconbtn" onclick="go('${ME ? "profile" : "login"}')" title="Profile">${ME && ME.avatar ? `<img src="${ME.avatar}">` : ME ? initial(ME.name) : `<svg viewBox="0 0 24 24" fill="currentColor" fill="none" stroke="#111" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>`}</button>
    <button class="iconbtn" onclick="openDrawer()" title="Menu">⋮</button>
  </div></header>`;
}
function drawer() {
  const item = (label, fn) => `<button class="item" onclick="${fn}"><span>${label}</span><span class="chev">›</span></button>`;
  const goSec = id => `closeDrawer();go('home');setTimeout(()=>document.getElementById('${id}')?.scrollIntoView({behavior:'smooth'}),80)`;
  return `<div class="drawer" onclick="if(event.target===this)closeDrawer()"><div class="panel">
    <div class="prof"><div class="av">${ME && ME.avatar ? `<img src="${ME.avatar}">` : ME ? initial(ME.name) : "👤"}</div>
      <div><b>${ME ? esc(ME.name) : "অতিথি (Guest)"}</b>
      <div style="color:#aaa;font-size:13px">${ME ? esc(ME.mobile) + " · ব্যালেন্স " + tk(ME.balance) : "লগইন ছাড়াই অর্ডার করা যাবে"}</div></div>
      <button class="item" style="width:auto;margin-left:auto;padding:6px" onclick="closeDrawer()">✕</button></div>
    ${item("🛒 নতুন অর্ডার (New Order)", goSec("platforms"))}
    ${item("📦 আমার অর্ডার (Orders)", "closeDrawer();go('myorders')")}
    ${item("🧩 সব সার্ভিস (Services)", goSec("platforms"))}
    ${item("👛 Wallet · ওয়ালেট", "closeDrawer();go('wallet')")}
    ${item("💰 Add Funds", "closeDrawer();go('addfunds')")}
    <div class="sep"></div>
    ${item("🔎 অর্ডার ট্র্যাক (Track)", "closeDrawer();go('myorders')")}
    ${item("👑 প্রিমিয়াম সার্ভিস (Premium)", goSec("premium"))}
    ${item("⭐ কাস্টমার রিভিউ (Reviews)", goSec("reviews"))}
    ${item("❓ সাধারণ প্রশ্ন (FAQ)", goSec("faq"))}
    <a class="item" href="${wa()}" target="_blank"><span>💬 সাপোর্ট (Support) · ${esc(S().whatsapp)}</span><span class="chev">›</span></a>
    <div class="sep"></div>
    ${ME ? item("👤 আমার প্রোফাইল", "closeDrawer();go('profile')") + item("🚪 লগআউট (Logout)", "logout()")
         : item("🔑 লগইন / রেজিস্টার", "closeDrawer();go('login')")}
    ${item("📱 Admin App Install করুন", "installApp()")}
    ${item("🔐 অ্যাডমিন প্যানেল · LIKE SHOP/admin", "closeDrawer();go('admin')")}
  </div></div>`;
}
function openDrawer(){ document.body.insertAdjacentHTML("beforeend", drawer()); }
function closeDrawer(){ document.querySelector(".drawer")?.remove(); }
async function logout(){ await api("/api/logout",{}); ME=null; closeDrawer(); go("home"); }
async function installApp(){
  if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; return; }
  alert("App install করতে:\n\nAndroid (Chrome): উপরের ⋮ মেনু → \"Install app\" / \"Add to Home screen\"\n\niPhone (Safari): Share বাটন → \"Add to Home Screen\"\n\nতাহলে হোম স্ক্রিনে LIKE SHOP আইকন বসবে, খুললেই অ্যাডমিন প্যানেল আসবে।");
}
function fabs() {
  if (view === "admin") return "";
  const n = H.liveOrders.length;
  return `${S().show_bell !== "0" ? `<button id="bellBtn" class="fab" onclick="openLivePanel()" title="Live Orders"><svg viewBox="0 0 24 24" width="26" height="26" fill="#f59e0b"><path d="M12 22c1.7 0 3-1.3 3-3H9c0 1.7 1.3 3 3 3zm7-6v-5c0-3.1-1.6-5.6-4.5-6.3V4a2.5 2.5 0 0 0-5 0v.7C6.6 5.4 5 7.9 5 11v5l-2 2v1h18v-1l-2-2z"/></svg>${n && !bellSeen ? `<span class="bdg">${n}</span>` : ""}</button>` : ""}
  ${S().show_chatbot !== "0" ? `<div id="botBubble">${esc(S().chatbot_bubble_text || "Order korte help lagbe?")}</div>
  <button id="botBtn" class="fab" onclick="toggleChat()" title="AI সহকারী">
    <svg width="40" height="40" viewBox="0 0 48 48"><rect x="8" y="14" width="32" height="26" rx="9" fill="#fff"/><circle cx="18" cy="27" r="3.4" fill="#111"/><circle cx="30" cy="27" r="3.4" fill="#111"/><path d="M18 34q6 4 12 0" stroke="#e1306c" stroke-width="2.6" fill="none" stroke-linecap="round"/><line x1="24" y1="14" x2="24" y2="7" stroke="#fff" stroke-width="3"/><circle cx="24" cy="6" r="3" fill="#ffb3cd"/><circle cx="11" cy="20" r="2.4" fill="#ffb3cd"/><circle cx="37" cy="20" r="2.4" fill="#ffb3cd"/></svg>
  </button>` : ""}`;
}
function liveRows(list) {
  if (!list.length) return `<p style="color:#888;text-align:center;padding:16px">এখনো কোনো অর্ডার নেই — প্রথম অর্ডারটা আপনার হোক! 🎉</p>`;
  return list.map(o => `<div class="liveRow"><span class="dot"></span><div style="flex:1">
    <b>${esc(o.name)}</b> · ${esc(o.platform)}<br><span style="color:#777">${esc(o.service)} · পরিমাণ ${Number(o.quantity).toLocaleString()} · ${ago(o.createdAt)}</span></div>
    <div style="text-align:right"><b>${tk(o.amount)}</b><br><span class="badge ${badgeCls(o.status)}">${esc(statusBn[o.status]||o.status)}</span></div></div>`).join("");
}
async function openLivePanel() {
  bellSeen = true; document.querySelector("#bellBtn .bdg")?.remove();
  document.querySelector(".livePanel")?.remove();
  try { H = await api("/api/home"); } catch(e) {}
  document.body.insertAdjacentHTML("beforeend", `<div class="livePanel">
    <div class="row" style="justify-content:space-between"><b>🔴 লাইভ অর্ডার (Live Orders)</b>
    <button class="btn ghost small" onclick="document.querySelector('.livePanel').remove()">✕ বন্ধ</button></div>
    ${liveRows(H.liveOrders)}</div>`);
}
function arcHtml() {
  const ps = H.platforms;
  return `<div class="arc" id="arc">${ps.map((p, i) => {
    let d = i - arcIdx; if (d > ps.length/2) d -= ps.length; if (d < -ps.length/2) d += ps.length;
    const x = d * (window.innerWidth < 560 ? 128 : 172), r = d * -34, sc = Math.max(.6, 1 - Math.abs(d) * .14), op = Math.abs(d) > 3 ? 0 : 1 - Math.abs(d) * .2;
    const grad = p.slug === "instagram" ? "linear-gradient(150deg,#feda75,#fa7e1e 30%,#d62976 58%,#962fbf 82%,#4f5bd5)"
      : p.slug === "snapchat" ? "linear-gradient(150deg,#f7e600,#d9b800)" : `linear-gradient(150deg,${p.color},#141414)`;
    return `<button class="arcCard" data-i="${i}" style="background:${grad};transform:translateX(${x}px) translateZ(${-Math.abs(d)*70}px) rotateY(${r}deg) scale(${sc});opacity:${op};z-index:${20-Math.abs(d)};pointer-events:${op?"auto":"none"}"
      onclick="arcTap(${i},'${p.slug}')"><span class="ic">${pIcon(p.slug)}</span><b>${esc(p.name)}</b>
      <span>${p.serviceCount}টি সার্ভিস</span><span class="from">From ${tk(p.startingRate)}/1K</span></button>`;
  }).join("")}</div>
  <div class="arcDots">${ps.slice(0,6).map((_,i)=>`<i class="${i===arcIdx%6?"on":""}"></i>`).join("")}</div>`;
}
function arcMove(d){ arcIdx = (arcIdx + d + H.platforms.length) % H.platforms.length; refreshArc(); }
function refreshArc(){ const a=$("#arc"); if(!a) return; const tmp=document.createElement("div"); tmp.innerHTML=arcHtml();
  a.replaceWith(tmp.firstElementChild); const dots=document.querySelector(".arcDots"); if(dots&&tmp.children[1]) dots.replaceWith(tmp.children[1]); bindArc(); }
let arcPauseUntil=0;
function bindArc(){ const a=$("#arc"); if(!a||a.dataset.bound) return; a.dataset.bound=1;
  let sx=null, moved=false;
  a.addEventListener("pointerdown",e=>{sx=e.clientX;moved=false;arcPauseUntil=Date.now()+6000;});
  a.addEventListener("pointermove",e=>{ if(sx===null) return; const dx=e.clientX-sx;
    if(Math.abs(dx)>46){ arcMove(dx<0?1:-1); sx=e.clientX; moved=true; arcPauseUntil=Date.now()+6000; }});
  const end=()=>{sx=null;}; a.addEventListener("pointerup",end); a.addEventListener("pointercancel",end);
  a.addEventListener("click",e=>{ if(moved){e.stopPropagation();e.preventDefault();moved=false;} },true);
}
function arcTap(i, slug){ arcPauseUntil=Date.now()+6000; if (i === arcIdx) openPlatform(slug); else { arcIdx = i; refreshArc(); } }
function homeHtml() {
  const s = S();
  const plats = showAllPlatforms ? H.platforms : H.platforms.slice(0, 6);
  const avg = H.reviews.length ? (H.reviews.reduce((a,r)=>a+r.stars,0)/H.reviews.length).toFixed(1) : null;
  return `${s.announcement_on === "1" && s.announcement ? `<div class="announce">📢 ${esc(s.announcement)} ${esc(s.offer_price_label)}</div>` : ""}
  ${s.show_hero !== "0" ? `<div class="hero"><h1>${esc(s.hero_headline).replace("গ্রোথ","<b>গ্রোথ</b>")}</h1>
    ${arcHtml()}
    <div class="heroCta">
      <button class="btn accent" onclick="document.getElementById('platforms').scrollIntoView({behavior:'smooth'})">${esc(s.hero_cta_text||"অর্ডার করুন")}</button>
      <a class="btn ghost" style="text-decoration:none" href="${wa()}" target="_blank">WhatsApp ${esc(s.whatsapp)}</a></div></div>` : ""}
  ${s.show_platforms !== "0" ? `<section id="platforms"><h2>সব প্ল্যাটফর্মের সার্ভিস</h2><p class="sub">প্ল্যাটফর্মে চাপ দিলেই সার্ভিস ও দাম দেখতে পাবেন</p>
    <div class="platGrid">${plats.map(p => `<button class="pcard" onclick="openPlatform('${p.slug}')">
      <span class="ic" style="background:${p.slug==="instagram"?"linear-gradient(140deg,#feda75,#d62976 55%,#962fbf)":p.color}">${pIcon(p.slug)}</span><b>${esc(p.name)}</b>
      <span>${p.tags.map(esc).join(" · ")}</span><div class="rate">From ${tk(p.startingRate)}/1K · ${p.serviceCount} সার্ভিস</div></button>`).join("")}</div>
    ${!showAllPlatforms ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" onclick="showAllPlatforms=true;render()">আরও প্ল্যাটফর্ম দেখুন (আরও ${H.platforms.length-6}টি)</button></div>` : ""}</section>` : ""}
  ${s.show_live_orders !== "0" ? `<section><h2>🔴 লাইভ অর্ডার</h2><p class="sub">সাম্প্রতিক আসল অর্ডারগুলো</p>
    <div class="card">${liveRows(H.liveOrders)}</div></section>` : ""}
  ${s.show_how !== "0" ? `<section><h2>কিভাবে অর্ডার করবেন?</h2><p class="sub">মাত্র ৩ ধাপে</p><div class="howGrid">
    ${[["১","সার্ভিস বাছুন","প্ল্যাটফর্ম → সার্ভিস → পরিমাণ ও লিঙ্ক দিন"],["২","পেমেন্ট করুন","bKash/Nagad/Rocket/Upay Send Money করে Transaction ID দিন"],["৩","Order ID পান","অ্যাডমিন কনফার্ম করলেই কাজ শুরু, Order ID দিয়ে ট্র্যাক করুন"]]
      .map(x=>`<div class="card howCard"><div class="num">${x[0]}</div><b style="font-size:17px">${x[1]}</b><p style="color:#666;margin-top:7px;line-height:1.65">${x[2]}</p></div>`).join("")}</div></section>` : ""}
  ${s.show_premium !== "0" ? `<section id="premium"><h2>প্রিমিয়াম সার্ভিস</h2><p class="sub">ওয়েবসাইট, ব্র্যান্ডিং ও গ্রোথ প্যাকেজ</p><div class="premGrid">
    ${H.premium.map(p => `<div class="card premCard"><b style="font-size:17px">${esc(p.title)}</b>
      <p style="color:#666;margin:8px 0;line-height:1.65">${esc(p.description)}</p>
      <div class="row" style="justify-content:space-between"><b style="color:var(--accent)">${esc(p.priceLabel)}</b>
      <button class="btn small" onclick="premiumTap('${esc(p.action)}','${esc(p.title)}')">অর্ডার করুন</button></div></div>`).join("")}</div></section>` : ""}
  ${s.show_faq !== "0" ? `<section id="faq"><h2>সাধারণ প্রশ্ন (FAQ)</h2><p class="sub">জানার মতো সব উত্তর</p>
    ${H.faqs.map((f,i)=>`<div class="faq"><button onclick="document.getElementById('faq${i}').style.display=document.getElementById('faq${i}').style.display==='none'?'block':'none'">${esc(f.question)} ▾</button>
      <p id="faq${i}" style="display:none">${esc(f.answer)}</p></div>`).join("")}</section>` : ""}
  ${s.show_reviews !== "0" ? `<section id="reviews"><h2>কাস্টমার রিভিউ ⭐</h2>
    <p class="sub">${avg ? `গড় রেটিং ${avg} ★ · মোট ${H.reviews.length}টি রিভিউ` : "প্রথম রিভিউটা আপনার হোক!"}</p>
    <div class="revGrid">
    ${H.reviews.map(r=>`<div class="card"><div class="stars">${"★".repeat(r.stars)}${"☆".repeat(5-r.stars)}</div>
      <p style="margin:8px 0;line-height:1.65">${esc(r.text)}</p>
      <b>${esc(r.name)}</b> ${r.verified?'<span class="badge green">✓ যাচাইকৃত কাস্টমার</span>':""}
      <div style="color:#888;font-size:12px">${esc(r.service||"")} · ${ago(r.createdAt)}</div></div>`).join("")}
    <form class="card" onsubmit="submitReview(event)"><b>আপনার রিভিউ দিন</b>
      <label>নাম</label><input name="name" required>
      <label>রেটিং</label><select name="stars"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select>
      <label>কোন সার্ভিস নিয়েছেন</label><input name="service" placeholder="যেমন: Facebook Followers">
      <label>Order ID (থাকলে)</label><input name="orderId" placeholder="LW-XXXXXX">
      <label>আপনার অভিজ্ঞতা</label><textarea name="text" required rows="3"></textarea>
      <div id="revMsg"></div><button class="btn accent" style="margin-top:14px;width:100%">রিভিউ পাঠান</button></form></div></section>` : ""}
  <footer><img src="/logo.jpg" style="width:54px;height:54px;border-radius:14px"><br>
    <b style="font-size:19px">${esc(s.brand_name)}</b> · ${esc(s.tagline)}<br>
    🌐 ${esc(s.website)} · 💬 WhatsApp <a href="${wa()}" target="_blank">${esc(s.whatsapp)}</a> · ${esc(s.support)}
    ${s.footer_text ? `<br>${esc(s.footer_text)}` : ""}
    <br><button class="btn ghost small" style="margin-top:12px" onclick="go('admin')">অ্যাডমিন প্যানেল</button></footer>`;
}
function premiumTap(action, title){
  if (action === "facebook") return openPlatform("facebook");
  if (action === "instagram") return openPlatform("instagram");
  window.open(wa(`আসসালামু আলাইকুম, "${title}" সার্ভিসটা নিতে চাই। বিস্তারিত জানাবেন?`), "_blank");
}
async function submitReview(e){
  e.preventDefault(); const f = new FormData(e.target);
  try { await api("/api/reviews", { name:f.get("name"), stars:Number(f.get("stars")), service:f.get("service"), text:f.get("text"), orderId:f.get("orderId") });
    $("#revMsg").innerHTML = `<div class="ok">ধন্যবাদ! রিভিউ পাঠানো হয়েছে — অ্যাডমিন অনুমোদন করলেই এখানে দেখাবে।</div>`; e.target.reset();
  } catch(err){ $("#revMsg").innerHTML = `<div class="err">${esc(err.message)}</div>`; }
}

// ---------- order flow ----------
function openPlatform(slug){
  const p = CAT.platforms.find(x => x.slug === slug); if (!p) return;
  order = { platform: p, service: p.services[0], qty: p.services[0]?.minQty || 1000 };
  view = "order"; render(); window.scrollTo(0,0);
}
function orderHtml(){
  const p = order.platform, svc = order.service;
  const { amount, pct } = priceFor(svc, order.qty || svc.minQty);
  return `<section><button class="btn ghost small" onclick="go('home')">← হোম</button>
  <h2 style="margin-top:14px"><span style="display:inline-grid;place-items:center;width:44px;height:44px;border-radius:13px;background:${p.slug==="instagram"?"linear-gradient(140deg,#feda75,#d62976 55%,#962fbf)":p.color};vertical-align:-12px;margin-right:6px"><span style="display:grid;place-items:center;width:26px;height:26px;color:#fff">${pIcon(p.slug,26)}</span></span> ${esc(p.name)} সার্ভিস</h2>
  <p class="sub">সার্ভিস বেছে পরিমাণ ও লিঙ্ক দিন</p>
  ${p.services.map(s=>`<button class="svc ${s.id===svc.id?"sel":""}" onclick="pickService(${s.id})">
    <span><b>${esc(s.name)}</b><br><small style="color:#888">Min ${s.minQty.toLocaleString()} · Max ${s.maxQty.toLocaleString()} ${esc(s.note||"")}</small></span>
    <b style="color:var(--accent)">${tk(s.rate)}/1K</b></button>`).join("")}
  <div class="card"><label>পরিমাণ (Quantity)</label>
    <input type="number" id="qty" value="${order.qty}" min="${svc.minQty}" max="${svc.maxQty}" oninput="order.qty=Number(this.value);updTotal()">
    <div class="chips">${[1000,5000,10000,20000,50000,100000].filter(q=>q>=svc.minQty&&q<=svc.maxQty).map(q=>`<button class="chip" onclick="order.qty=${q};render()">${q.toLocaleString()}</button>`).join("")}</div>
    <label>আপনার পেজ / প্রোফাইল / পোস্টের লিঙ্ক</label><input id="link" placeholder="https://facebook.com/..." value="${esc(order.link||"")}">
    <label>আপনার নাম</label><input id="oname" value="${esc(order.name || ME?.name || "")}">
    <label>মোবাইল নম্বর</label><input id="omobile" placeholder="01XXXXXXXXX" value="${esc(order.mobile || ME?.mobile || "")}">
    <div id="totalBox" style="margin:16px 0;font-size:18px">মোট: <b>${tk(amount)}</b>${pct?` <span class="badge green">${pct}% ডিসকাউন্ট</span>`:""}</div>
    <div id="ordMsg"></div>
    <button class="btn accent" style="width:100%" onclick="toPayment()">পেমেন্টে যান →</button>
    ${ME ? "" : `<p style="text-align:center;color:#888;margin-top:10px">অতিথি হিসেবে অর্ডার করছেন — লগইন ছাড়াই অর্ডার সম্পন্ন হবে</p>`}
  </div></section>`;
}
function pickService(id){ order.service = order.platform.services.find(s=>s.id===id); order.qty = Math.max(order.qty||0, order.service.minQty); render(); }
function updTotal(){ const {amount,pct} = priceFor(order.service, order.qty||0);
  $("#totalBox").innerHTML = `মোট: <b>${tk(amount)}</b>${pct?` <span class="badge green">${pct}% ডিসকাউন্ট</span>`:""}`; }
function toPayment(){
  order.link = $("#link").value; order.name = $("#oname").value; order.mobile = $("#omobile").value;
  if (!order.link.trim() || !order.name.trim() || !/^01[3-9]\d{8}$/.test(order.mobile))
    { $("#ordMsg").innerHTML = `<div class="err">লিঙ্ক, নাম আর সঠিক মোবাইল (01XXXXXXXXX) দিন</div>`; return; }
  order.payMethod = order.payMethod || "bKash"; view = "payment"; render(); window.scrollTo(0,0);
}
function paymentHtml(){
  const { amount } = priceFor(order.service, order.qty);
  const methods = H.payments.filter(p=>p.kind==="send_money");
  const sel = methods.find(m=>m.name===order.payMethod) || methods[0];
  return `<section><button class="btn ghost small" onclick="view='order';render()">← ফিরুন</button>
  <h2 style="margin-top:14px">পেমেন্ট করুন</h2><p class="sub">${esc(order.service.name)} · ${order.qty.toLocaleString()} · <b>${tk(amount)}</b></p>
  <div class="card">
    ${ME && ME.balance >= amount ? `<button class="btn accent" style="width:100%;margin-bottom:14px" onclick="placeOrder('wallet')">👛 Wallet ব্যালেন্স (${tk(ME.balance)}) দিয়ে পেমেন্ট করুন</button>` : ""}
    <b>পেমেন্ট মাধ্যম বাছুন</b>
    <div class="paygrid">${methods.map(m=>`<button class="paycard ${m.name===sel.name?"sel":""}" onclick="order.payMethod='${m.name}';render()">${payIcon(m.name)}${esc(m.name)}<small>Send Money</small></button>`).join("")}</div>
    <div class="receipt">📱 <b>${esc(sel.name)} Send Money:</b> <b style="font-size:19px">${esc(sel.number)}</b>
      <button class="btn ghost small" onclick="navigator.clipboard.writeText('${sel.number}');this.textContent='কপি হয়েছে ✓'">কপি</button><br>
      ঠিক <b>${tk(amount)}</b> Send Money করুন, তারপর নিচে Transaction ID দিন।</div>
    <label>Transaction ID</label><input id="trxid" placeholder="যেমন: 9HX7K2ABCD">
    <div id="payMsg"></div>
    <button class="btn accent" style="width:100%;margin-top:16px" onclick="placeOrder('${sel.name}')">✅ পেমেন্ট কনফার্ম করুন</button>
    <p style="color:#888;text-align:center;margin-top:10px">Bank / USDT পেমেন্টের জন্য <a href="${wa()}" target="_blank">WhatsApp</a> করুন</p>
  </div></section>`;
}
async function placeOrder(method){
  const trxId = method === "wallet" ? "" : $("#trxid").value.trim();
  if (method !== "wallet" && !trxId) { $("#payMsg").innerHTML = `<div class="err">Transaction ID দিন</div>`; return; }
  try {
    const d = await api("/api/orders", { serviceId: order.service.id, quantity: order.qty, link: order.link,
      name: order.name, mobile: order.mobile, payMethod: method, trxId });
    order.done = d.order; view = "success"; H = await api("/api/home");
    if (ME) ME = (await api("/api/me")).customer;
    render(); window.scrollTo(0,0);
  } catch(e){ $("#payMsg").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}
function successHtml(){
  const o = order.done;
  return `<section><div class="card" style="text-align:center"><div style="font-size:52px">🎉</div>
  <h2>অর্ডার সফল হয়েছে!</h2><p class="sub">Order ID: <b>${esc(o.orderId)}</b></p>
  <div class="receipt" style="text-align:left">🧾 <b>পেমেন্ট রিসিপ্ট</b><br>
    Order ID: ${esc(o.orderId)}<br>সার্ভিস: ${esc(o.serviceName)}<br>পরিমাণ: ${o.quantity.toLocaleString()}<br>
    পরিমাণ টাকা: <b>${tk(o.amount)}</b><br>মাধ্যম: ${esc(o.payMethod)}${o.trxId?`<br>Transaction ID: ${esc(o.trxId)}`:""}<br>
    স্ট্যাটাস: <span class="badge ${badgeCls(o.status)}">${esc(statusBn[o.status]||o.status)}</span></div>
  <div class="row" style="justify-content:center;margin-top:18px">
    <button class="btn ghost" onclick="navigator.clipboard.writeText('${esc(o.orderId)}');this.textContent='কপি হয়েছে ✓'">Order ID কপি</button>
    <a class="btn" style="text-decoration:none" target="_blank" href="${wa(`আসসালামু আলাইকুম, আমার Order ID: ${o.orderId}, ${o.serviceName}, ${tk(o.amount)} পেমেন্ট করেছি।`)}">WhatsApp-এ জানান</a>
    <button class="btn accent" onclick="go('home')">হোমে ফিরুন</button></div></div></section>`;
}
// ---------- account pages ----------
function loginHtml(){
  return `<section><div class="card" style="max-width:460px;margin:auto"><h2>লগইন / রেজিস্টার</h2>
  <p class="sub">অ্যাকাউন্ট থাকলে Wallet, অর্ডার হিস্ট্রি সব এক জায়গায়</p>
  <div class="tabs"><button id="tabL" class="on" onclick="authTab(true)">লগইন</button>
  <button id="tabR" onclick="authTab(false)">রেজিস্টার</button></div>
  <form onsubmit="authSubmit(event)">
    <div id="nameRow" style="display:none"><label>নাম</label><input id="aName"></div>
    <label>মোবাইল</label><input id="aMobile" placeholder="01XXXXXXXXX" required>
    <label>পাসওয়ার্ড</label><input id="aPass" type="password" required>
    <div id="authMsg"></div>
    <button class="btn accent" style="width:100%;margin-top:16px" id="authBtn">লগইন করুন</button></form>
  <p style="text-align:center;color:#888;margin-top:12px">লগইন ছাড়াও অতিথি হিসেবে অর্ডার করা যাবে</p></div></section>`;
}
let isLogin = true;
function authTab(l){ isLogin=l; $("#nameRow").style.display=l?"none":"block";
  $("#tabL").classList.toggle("on",l); $("#tabR").classList.toggle("on",!l);
  $("#authBtn").textContent = l?"লগইন করুন":"রেজিস্টার করুন"; }
async function authSubmit(e){ e.preventDefault();
  try { const d = await api(isLogin?"/api/login":"/api/register",
      { name:$("#aName").value, mobile:$("#aMobile").value.trim(), password:$("#aPass").value });
    ME = d.customer; go("profile");
  } catch(err){ $("#authMsg").innerHTML = `<div class="err">${esc(err.message)}</div>`; } }
async function profileHtml(){
  if (!ME) return loginHtml();
  const mine = (await api("/api/myorders")).orders;
  return `<section><div class="card" style="text-align:center">
    <label style="cursor:pointer"><span class="iconbtn" style="width:84px;height:84px;font-size:34px;margin:auto">${ME.avatar?`<img src="${ME.avatar}">`:initial(ME.name)}</span>
    <input type="file" accept="image/*" style="display:none" onchange="uploadAvatar(event)"></label>
    <h2 style="margin-top:10px">${esc(ME.name)}</h2><p class="sub">${esc(ME.mobile)} · ছবিতে চাপ দিলে প্রোফাইল ছবি বদলাবে</p>
    <div class="stats"><div class="stat">${tk(ME.balance)}<small>Wallet ব্যালেন্স</small></div>
    <div class="stat">${mine.length}<small>মোট অর্ডার</small></div>
    <div class="stat">${tk(mine.reduce((s,o)=>s+o.amount,0))}<small>মোট খরচ</small></div></div>
    <div class="row" style="justify-content:center;margin-top:16px">
      <button class="btn accent" onclick="go('wallet')">👛 Wallet</button>
      <button class="btn" onclick="go('addfunds')">💰 Add Funds</button>
      <button class="btn ghost" onclick="logout()">লগআউট</button></div></div>
    <h2 style="margin:30px 0 14px">আমার অর্ডার</h2>${ordersTable(mine)}</section>`;
}
function uploadAvatar(e){
  const f = e.target.files[0]; if (!f) return;
  const img = new Image(); img.onload = async () => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d"), m = Math.min(img.width, img.height);
    x.drawImage(img, (img.width-m)/2, (img.height-m)/2, m, m, 0, 0, 256, 256);
    await api("/api/avatar", { avatar: c.toDataURL("image/jpeg", .82) });
    ME = (await api("/api/me")).customer; render();
  }; img.src = URL.createObjectURL(f);
}
function ordersTable(list){
  if (!list.length) return `<div class="card" style="text-align:center;color:#888">এখনো অর্ডার নেই</div>`;
  return `<div class="card" style="overflow:auto"><table><tr><th>Order ID</th><th>সার্ভিস</th><th>পরিমাণ</th><th>টাকা</th><th>স্ট্যাটাস</th><th>সময়</th></tr>
  ${list.map(o=>`<tr><td><b>${esc(o.orderId)}</b></td><td>${esc(o.serviceName)}</td><td>${o.quantity.toLocaleString()}</td>
    <td>${tk(o.amount)}</td><td><span class="badge ${badgeCls(o.status)}">${esc(statusBn[o.status]||o.status)}</span></td><td>${ago(o.createdAt)}</td></tr>`).join("")}</table></div>`;
}
async function myordersHtml(){
  const mine = ME ? (await api("/api/myorders")).orders : [];
  return `<section><h2>অর্ডার ট্র্যাক করুন</h2><p class="sub">Order ID দিয়ে স্ট্যাটাস দেখুন</p>
  <div class="card"><div class="row"><input id="trackId" placeholder="LW-XXXXXX" style="flex:1">
  <button class="btn accent" onclick="track()">ট্র্যাক</button></div><div id="trackOut"></div></div>
  ${ME ? `<h2 style="margin:30px 0 14px">আমার অর্ডার</h2>${ordersTable(mine)}` : `<p style="text-align:center;margin-top:18px"><button class="btn ghost" onclick="go('login')">লগইন করে আমার অর্ডার দেখুন</button></p>`}</section>`;
}
async function track(){
  try { const o = await api("/api/track/" + encodeURIComponent($("#trackId").value.trim()));
    $("#trackOut").innerHTML = `<div class="ok">${esc(o.orderId)} · ${esc(o.service)} · ${o.quantity.toLocaleString()} · ${tk(o.amount)}<br>স্ট্যাটাস: <b>${esc(statusBn[o.status]||o.status)}</b></div>`;
  } catch(e){ $("#trackOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}
async function walletHtml(){
  if (!ME) return loginHtml();
  const w = await api("/api/wallet");
  return `<section><h2>👛 Wallet</h2><p class="sub">${esc(ME.name)} · ${esc(ME.mobile)}</p>
  <div class="card" style="text-align:center;background:linear-gradient(140deg,#111,#3b0a22);color:#fff">
    <div style="color:#ffb3cd;font-weight:700">Available Balance</div><div style="font-size:42px;font-weight:900">${tk(w.balance)}</div>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button class="btn accent" onclick="go('addfunds')">💰 Add Funds</button>
      <button class="btn ghost" onclick="go('home')">অর্ডার করুন</button></div></div>
  <div class="stats"><div class="stat">${tk(w.totalAdded)}<small>মোট যোগ</small></div>
  <div class="stat">${tk(w.pending)}<small>Pending Add Funds</small></div></div>
  <h2 style="margin:28px 0 14px">Transaction History</h2>
  <div class="card">${w.history.length ? w.history.map(h=>`<div class="liveRow"><div style="flex:1">
    <b>${h.type==="deposit"?"Add Funds":h.type==="order"?"অর্ডার পেমেন্ট":"Admin Adjustment"}</b> · ${esc(h.method)}<br>
    <span style="color:#888">${esc(h.trxId||"")} · ${ago(h.at)}</span></div>
    <div style="text-align:right"><b style="color:${h.amount>=0?"#16a34a":"#dc2626"}">${h.amount>=0?"+":""}${tk(h.amount)}</b><br>
    <span class="badge ${badgeCls(h.status)}">${esc(statusBn[h.status]||h.status)}</span></div></div>`).join("")
    : `<p style="text-align:center;color:#888;padding:14px">এখনো কোনো লেনদেন নেই</p>`}</div></section>`;
}
async function addfundsHtml(){
  if (!ME) return `<section><div class="card" style="text-align:center"><h2>💰 Add Funds</h2>
    <p class="sub">Wallet-এ টাকা যোগ করতে আগে লগইন/রেজিস্টার করুন</p>
    <button class="btn accent" onclick="go('login')">লগইন করুন</button></div></section>`;
  const methods = H.payments.filter(p=>p.kind==="send_money");
  const sel = methods.find(m=>m.name===(order.fundMethod||"bKash")) || methods[0];
  return `<section><h2>💰 Add Funds</h2><p class="sub">Bangladesh · BDT · ব্যালেন্স ${tk(ME.balance)}</p>
  <div class="card"><b>পেমেন্ট মাধ্যম বাছুন</b>
  <div class="paygrid">${methods.map(m=>`<button class="paycard ${m.name===sel.name?"sel":""}" onclick="order.fundMethod='${m.name}';render()">${payIcon(m.name)}${esc(m.name)}<small>Send Money</small></button>`).join("")}</div>
  <div class="receipt">1) <b>${esc(sel.name)} Send Money:</b> <b style="font-size:18px">${esc(sel.number)}</b>
    <button class="btn ghost small" onclick="navigator.clipboard.writeText('${sel.number}');this.textContent='কপি ✓'">কপি</button><br>
    2) ঠিক Amount-এর টাকা পাঠান &nbsp; 3) Transaction ID বসিয়ে সাবমিট করুন &nbsp; 4) অ্যাডমিন approve করলেই ব্যালেন্সে যোগ হবে</div>
  <label>Amount (BDT)</label><input type="number" id="fundAmt" placeholder="500">
  <div class="chips">${[100,200,500,1000,2000].map(a=>`<button class="chip" onclick="document.getElementById('fundAmt').value=${a}">${tk(a)}</button>`).join("")}</div>
  <label>Transaction ID</label><input id="fundTrx" placeholder="9HX7K2ABCD">
  <div id="fundMsg"></div>
  <button class="btn accent" style="width:100%;margin-top:16px" onclick="submitFund('${sel.name}')">Add Funds সাবমিট করুন</button>
  <p style="text-align:center;color:#888;margin-top:10px">সমস্যা হলে <a href="${wa()}" target="_blank">WhatsApp সাপোর্ট</a></p></div>
  <div id="fundHist"></div></section>`;
}
async function submitFund(method){
  try { await api("/api/addfunds", { amount:Number($("#fundAmt").value), method, trxId:$("#fundTrx").value.trim() });
    $("#fundMsg").innerHTML = `<div class="ok">✅ অনুরোধ পাঠানো হয়েছে (Pending)। অ্যাডমিন approve করলেই Wallet ব্যালেন্সে যোগ হবে।</div>`;
  } catch(e){ $("#fundMsg").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

async function loadFundHistory(){
  try { const w = await api("/api/wallet"); const el = $("#fundHist"); if(!el) return;
    const deps = w.history.filter(h=>h.type==="deposit");
    el.innerHTML = `<h2 style="margin:30px 0 14px">Add Funds History</h2><div class="card">${
      deps.length ? deps.map(h=>`<div class="liveRow"><div style="flex:1"><b>${esc(h.method)}</b> · ${esc(h.trxId||"")}<br>
      <span style="color:#888">${ago(h.at)}</span></div><div style="text-align:right"><b>${tk(h.amount)}</b><br>
      <span class="badge ${badgeCls(h.status)}">${esc(statusBn[h.status]||h.status)}</span></div></div>`).join("")
      : `<p style="text-align:center;color:#888;padding:14px">এখনো কোনো Add Funds অনুরোধ নেই</p>`}</div>`;
  } catch(e){}
}
// ---------- AI chatbot ----------
let chat = null; // {step, data}
function toggleChat(){
  const el = document.querySelector(".chat");
  if (el) { el.remove(); return; }
  document.querySelector(".livePanel")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="chat">
    <div class="chatHead"><span style="font-size:22px">🤖</span><div style="flex:1">LIKE SHOP AI সহকারী<div style="font-size:11px;color:#ffb3cd">● Online · অর্ডার করে দিতে পারি</div></div>
    <button class="btn ghost small" onclick="document.querySelector('.chat').remove()">✕</button></div>
    <div class="chatBody" id="chatBody"></div>
    <div class="chatFoot"><input id="chatIn" placeholder="লিখুন… যেমন: 20k Facebook follower lagbe"
      onkeydown="if(event.key==='Enter')chatSend()"><button class="btn accent" onclick="chatSend()">➤</button></div></div>`);
  if (!chat) { chat = { step:"idle", data:{} };
    botSay(S().chatbot_greeting || "আসসালামু আলাইকুম! আমি LIKE SHOP-এর AI সহকারী 🤖");
    botChips(["অর্ডার করতে চাই","Facebook follower দাম কত?","পেমেন্ট কিভাবে করবো?","অর্ডার ট্র্যাক","ওয়েবসাইট বানাতে চাই"]);
  }
}
function botSay(html){ const b=$("#chatBody"); if(!b) return;
  b.insertAdjacentHTML("beforeend", `<div class="msg bot">${html}</div>`); b.scrollTop = b.scrollHeight; }
function meSay(t){ const b=$("#chatBody"); b.insertAdjacentHTML("beforeend", `<div class="msg me">${esc(t)}</div>`); b.scrollTop = b.scrollHeight; }
function botChips(list){ const b=$("#chatBody"); if(!b) return;
  b.insertAdjacentHTML("beforeend", `<div class="chips">${list.map(c=>`<button class="chip" onclick="chatAsk('${c.replace(/'/g,"")}')">${esc(c)}</button>`).join("")}</div>`);
  b.scrollTop = b.scrollHeight; }
function chatAsk(t){ meSay(t); handleChat(t); }
function chatSend(){ const i=$("#chatIn"); const t=i.value.trim(); if(!t) return; i.value=""; meSay(t); handleChat(t); }
const has = (t, words) => words.some(w => t.includes(w));
function findService(t){
  let best=null, score=0;
  for (const p of CAT.platforms) for (const s of p.services) {
    let sc=0; const name=(p.name+" "+s.name).toLowerCase();
    for (const w of t.split(/\W+/)) if (w.length>2 && name.includes(w)) sc++;
    if (t.includes(p.name.toLowerCase().split(" ")[0])) sc+=2;
    if (sc>score){score=sc;best={p,s};}
  }
  return score>=2 ? best : null;
}
function parseQty(t){
  const m = t.replace(/,/g,"").match(/(\d+(?:\.\d+)?)\s*(k|hajar|হাজার|lakh|লাখ|m|million)?/i);
  if (!m) return null; let n = parseFloat(m[1]);
  if (/k|hajar|হাজার/i.test(m[2]||"")) n*=1000;
  if (/lakh|লাখ/i.test(m[2]||"")) n*=100000;
  if (/^m$|million/i.test(m[2]||"")) n*=1000000;
  return Math.round(n);
}
async function handleChat(raw){
  const t = raw.toLowerCase(); const d = chat.data;
  // guided order steps
  if (chat.step === "qty") { const q = parseQty(t);
    if (!q || q < d.svc.minQty || q > d.svc.maxQty) return botSay(`পরিমাণ ${d.svc.minQty.toLocaleString()}–${d.svc.maxQty.toLocaleString()} এর মধ্যে লিখুন। যেমন: 20000`);
    d.qty = q; chat.step = "link";
    const {amount,pct} = priceFor(d.svc,q);
    return botSay(`${q.toLocaleString()} × ${esc(d.svc.name)} = <b>${tk(amount)}</b>${pct?` (${pct}% ডিসকাউন্টসহ)`:""} ✅\nএবার আপনার পেজ/প্রোফাইল/পোস্টের <b>লিঙ্ক</b> দিন।`); }
  if (chat.step === "link") { d.link = raw.trim(); chat.step = "name"; return botSay("আপনার <b>নাম</b> লিখুন।"); }
  if (chat.step === "name") { d.name = raw.trim(); chat.step = "mobile"; return botSay("আপনার <b>মোবাইল নম্বর</b> দিন (01XXXXXXXXX)।"); }
  if (chat.step === "mobile") {
    if (!/^01[3-9]\d{8}$/.test(raw.trim())) return botSay("সঠিক মোবাইল নম্বর দিন, যেমন 01XXXXXXXXX");
    d.mobile = raw.trim(); chat.step = "confirm";
    const {amount} = priceFor(d.svc, d.qty);
    botSay(`📋 <b>অর্ডার সামারি</b>\nসার্ভিস: ${esc(d.svc.name)}\nপরিমাণ: ${d.qty.toLocaleString()}\nলিঙ্ক: ${esc(d.link)}\nনাম: ${esc(d.name)} · ${esc(d.mobile)}\nমোট: <b>${tk(amount)}</b>\n\nঠিক থাকলে পেমেন্ট মাধ্যম বাছুন:`);
    const methods = H.payments.filter(p=>p.kind==="send_money").map(p=>p.name);
    if (ME && ME.balance >= amount) methods.unshift("Wallet");
    return botChips([...methods, "বাতিল করুন"]); }
  if (chat.step === "confirm") {
    if (has(t,["বাতিল","cancel"])) { chat={step:"idle",data:{}}; return botSay("অর্ডার বাতিল করা হয়েছে। আর কিছু লাগলে বলুন 😊"); }
    const methods = H.payments.filter(p=>p.kind==="send_money");
    const m = methods.find(x=>t.includes(x.name.toLowerCase()));
    if (t.includes("wallet")) return chatPlaceOrder("wallet","");
    if (!m) return botSay("পেমেন্ট মাধ্যম বাছুন: bKash / Nagad / Rocket / Upay");
    d.method = m; chat.step = "trxid"; const {amount} = priceFor(d.svc,d.qty);
    return botSay(`📱 <b>${esc(m.name)} Send Money:</b> <b>${esc(m.number)}</b>\nঠিক <b>${tk(amount)}</b> পাঠিয়ে <b>Transaction ID</b>-টা এখানে লিখুন।`); }
  if (chat.step === "trxid") return chatPlaceOrder(d.method.name, raw.trim());
  if (chat.step === "service") {
    const f = findService(t);
    if (!f) return botSay("কোন প্ল্যাটফর্মের সার্ভিস চান? যেমন: Facebook follower, Instagram views, YouTube subscriber");
    return startChatOrder(f); }
  // custom Q&A first
  for (const q of CAT.qa || []) {
    const keys = String(q.keywords||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
    if (keys.some(k=>t.includes(k)) || t.includes(String(q.question||"").toLowerCase())) return botSay(esc(q.answer));
  }
  // intents
  if (has(t,["অর্ডার করতে","order korte","order chai","অর্ডার চাই","lagbe","লাগবে","kinte","কিনতে"])) {
    const f = findService(t);
    if (f) return startChatOrder(f, parseQty(t));
    chat.step = "service";
    return botSay("অবশ্যই! আমি নিজেই অর্ডার করে দিচ্ছি 😊\nকোন সার্ভিস চান? যেমন লিখুন: <b>20k Facebook follower</b> বা <b>Instagram views</b>"); }
  if (has(t,["দাম","price","koto","কত","rate","cost"])) {
    if (has(t,["website","ওয়েবসাইট","web site"])) return botSay("প্রফেশনাল ওয়েবসাইট <b>৳2,000–৳5,000</b> (বাজেট অনুযায়ী), ফ্রি .COM ডোমেইন + 5GB হোস্টিংসহ। বিস্তারিত জানতে WhatsApp করুন: " + esc(S().whatsapp));
    const f = findService(t);
    if (f) { const q = parseQty(t);
      if (q && q>=f.s.minQty && q<=f.s.maxQty) { const {amount,pct}=priceFor(f.s,q);
        return botSay(`${esc(f.s.name)}: প্রতি 1K <b>${tk(f.s.rate)}</b>\n${q.toLocaleString()} নিলে মোট <b>${tk(amount)}</b>${pct?` (${pct}% ডিসকাউন্টসহ)`:""}\nঅর্ডার করতে লিখুন: "অর্ডার করতে চাই"`); }
      return botSay(`${esc(f.s.name)}: প্রতি 1,000 = <b>${tk(f.s.rate)}</b> (Min ${f.s.minQty.toLocaleString()}, Max ${f.s.maxQty.toLocaleString()})\nপরিমাণ বললে মোট হিসাব করে দিচ্ছি, অর্ডারও করে দিতে পারি 😊`); }
    return botSay("কোন সার্ভিসের দাম জানতে চান? যেমন: Facebook follower দাম কত?"); }
  if (has(t,["পেমেন্ট","payment","bkash","nagad","rocket","upay","টাকা পাঠা","send money"]))
    return botSay(`পেমেন্ট মাধ্যম:\n📱 bKash Send Money: <b>${esc(H.payments.find(p=>p.name==="bKash")?.number||"")}</b>\n📱 Nagad/Rocket/Upay: <b>${esc(H.payments.find(p=>p.name==="Nagad")?.number||"")}</b>\nটাকা পাঠিয়ে Transaction ID দিলেই অর্ডার কনফার্মের জন্য যাবে। Wallet ব্যালেন্স থাকলে সেখান থেকেও পেমেন্ট হয়।`);
  if (has(t,["ট্র্যাক","track","order id","অর্ডার কোথায়","status"])) {
    const m = raw.toUpperCase().match(/LW-[A-Z0-9]+/);
    if (m) { try { const o = await api("/api/track/"+m[0]);
      return botSay(`${esc(o.orderId)} · ${esc(o.service)} · ${o.quantity.toLocaleString()} · ${tk(o.amount)}\nস্ট্যাটাস: <b>${esc(statusBn[o.status]||o.status)}</b>`);
    } catch(e){ return botSay("এই Order ID পাওয়া যায়নি। ঠিকমতো লিখুন, যেমন LW-ABC123"); } }
    return botSay("আপনার <b>Order ID</b>-টা লিখুন (যেমন LW-ABC123), স্ট্যাটাস বলে দিচ্ছি।"); }
  if (has(t,["wallet","ওয়ালেট","add fund","ব্যালেন্স","balance"]))
    return botSay("Wallet-এ টাকা যোগ করতে: লগইন → তিন ডট মেনু → <b>Add Funds</b> → bKash/Nagad/Rocket/Upay-তে Send Money করে Transaction ID দিন। অ্যাডমিন approve করলেই ব্যালেন্সে যোগ হবে, তারপর Wallet দিয়েই অর্ডার পেমেন্ট করা যাবে।");
  if (has(t,["login","লগইন","register","রেজিস্টার","account","অ্যাকাউন্ট"]))
    return botSay("লগইন ছাড়াই অতিথি হিসেবে অর্ডার করা যায়। তবে অ্যাকাউন্ট খুললে Wallet, অর্ডার হিস্ট্রি ও প্রোফাইল পাবেন। উপরে ডানদিকে 👤 আইকনে চাপ দিন।");
  if (has(t,["delivery","ডেলিভারি","কতক্ষণ","kotokhon","time","সময়"]))
    return botSay("পেমেন্ট যাচাই ম্যানুয়ালি হয় — সাধারণত কয়েক মিনিট থেকে কয়েক ঘণ্টায় কনফার্ম হয়। সার্ভিসভেদে ডেলিভারির সময় আলাদা হতে পারে, নিশ্চিত জানতে WhatsApp করুন: " + esc(S().whatsapp));
  if (has(t,["refund","রিফান্ড","ফেরত","guarantee","গ্যারান্টি","safe","নিরাপদ","password","পাসওয়ার্ড"]))
    return botSay("আমরা কখনো আপনার পাসওয়ার্ড চাই না — শুধু পাবলিক লিঙ্ক লাগে। রিফান্ড/গ্যারান্টির বিষয়টা সার্ভিসভেদে আলাদা, অ্যাডমিন WhatsApp-এ নিশ্চিত করে দেবেন: " + esc(S().whatsapp));
  if (has(t,["website","ওয়েবসাইট","business setup","ব্যবসা"]))
    return botSay("আমরা প্রফেশনাল ওয়েবসাইট বানাই <b>৳2,000–৳5,000</b>-এ (ফ্রি .COM ডোমেইন + 5GB হোস্টিং), আর Complete Digital Business Setup-ও আছে। বিস্তারিত: WhatsApp " + esc(S().whatsapp));
  if (has(t,["offer","অফার","package","প্যাকেজ","growth"]))
    return botSay("জনপ্রিয় প্যাকেজ:\n• Facebook 20K Follower ৳900 (+5K ফ্রি)\n• Facebook Growth Package ৳1,700\n• Instagram 1M Views ৳980\nঅর্ডার করতে লিখুন: অর্ডার করতে চাই");
  if (has(t,["whatsapp","যোগাযোগ","contact","support","সাপোর্ট","মানুষ","admin"]))
    return botSay(`সরাসরি কথা বলতে WhatsApp করুন: <b>${esc(S().whatsapp)}</b> (${esc(S().support)})`);
  if (has(t,["hi","hello","হাই","হ্যালো","আসসালামু","salam"]))
    return botSay("ওয়ালাইকুম আসসালাম! 😊 কিভাবে সাহায্য করতে পারি? দাম জানতে, অর্ডার করতে বা পেমেন্ট নিয়ে প্রশ্ন করুন।");
  if (has(t,["ধন্যবাদ","thank","thanks"])) return botSay("আপনাকেও ধন্যবাদ! 😊 আর কিছু লাগলে বলুন।");
  botSay(`দুঃখিত, এটা আমি নিশ্চিত জানি না — বানিয়ে বলবো না। অ্যাডমিনকে WhatsApp করুন: <b>${esc(S().whatsapp)}</b>`);
  botChips(["অর্ডার করতে চাই","Facebook follower দাম কত?","পেমেন্ট কিভাবে করবো?"]);
}
function startChatOrder(f, qty){
  chat.data = { svc: f.s, platform: f.p };
  if (qty && qty >= f.s.minQty && qty <= f.s.maxQty) {
    chat.data.qty = qty; chat.step = "link";
    const {amount,pct} = priceFor(f.s, qty);
    return botSay(`${esc(f.s.name)} · ${qty.toLocaleString()} = <b>${tk(amount)}</b>${pct?` (${pct}% ডিসকাউন্টসহ)`:""} ✅\nআপনার পেজ/প্রোফাইল/পোস্টের <b>লিঙ্ক</b> দিন।`);
  }
  chat.step = "qty";
  botSay(`${esc(f.s.name)} — প্রতি 1K <b>${tk(f.s.rate)}</b> (Min ${f.s.minQty.toLocaleString()}, Max ${f.s.maxQty.toLocaleString()})\nকত পরিমাণ নিতে চান? যেমন: 20000`);
}
async function chatPlaceOrder(method, trxId){
  const d = chat.data;
  try {
    const r = await api("/api/orders", { serviceId:d.svc.id, quantity:d.qty, link:d.link, name:d.name,
      mobile:d.mobile, payMethod:method, trxId });
    const o = r.order; chat = { step:"idle", data:{} };
    H = await api("/api/home"); if (ME) ME = (await api("/api/me")).customer;
    botSay(`🎉 <b>অর্ডার হয়ে গেছে!</b>\n<div class="receipt">🧾 <b>পেমেন্ট রিসিপ্ট</b><br>Order ID: <b>${esc(o.orderId)}</b><br>সার্ভিস: ${esc(o.serviceName)}<br>পরিমাণ: ${o.quantity.toLocaleString()}<br>টাকা: <b>${tk(o.amount)}</b><br>মাধ্যম: ${esc(o.payMethod)}${o.trxId?`<br>Transaction ID: ${esc(o.trxId)}`:""}<br>স্ট্যাটাস: ${esc(statusBn[o.status]||o.status)} — অ্যাডমিন কনফার্ম করবেন</div>`);
    botChips(["আরেকটা অর্ডার করতে চাই","অর্ডার ট্র্যাক"]);
    if (view === "home") render();
  } catch(e){ botSay("⚠️ " + esc(e.message)); }
}

// ---------- admin panel (/admin) ----------
let AD = null, adminTab = "dashboard";
async function adminHtml(){
  const st = await api("/api/admin/state");
  if (!st.loggedIn) return `<section><div class="card" style="max-width:440px;margin:6vh auto;text-align:center">
    <img src="/logo.jpg" style="width:70px;height:70px;border-radius:18px">
    <h2 style="margin-top:12px">🔒 LIKE SHOP/admin</h2>
    <p class="sub">${st.hasPin ? "অ্যাডমিন PIN দিন" : "প্রথমবার — নিজের 4-6 সংখ্যার PIN সেট করুন"}</p>
    <form onsubmit="adminLogin(event,${st.hasPin})">
      <input id="adminPin" type="password" inputmode="numeric" placeholder="PIN" style="text-align:center;font-size:22px;letter-spacing:6px">
      ${st.hasPin ? "" : `<input id="adminPin2" type="password" inputmode="numeric" placeholder="আবার PIN" style="text-align:center;font-size:22px;letter-spacing:6px;margin-top:10px">`}
      <div id="adminMsg"></div>
      <button class="btn accent" style="width:100%;margin-top:16px">${st.hasPin ? "অ্যাডমিন প্যানেলে ঢুকুন" : "PIN সেট করে ঢুকুন"}</button></form>
    <button class="btn ghost" style="width:100%;margin-top:10px" onclick="installApp()">📱 App Install করুন (Admin App)</button>
    <p style="margin-top:12px"><button class="btn ghost small" onclick="go('home')">← ওয়েবসাইটে ফিরুন</button></p></div></section>`;
  AD = await api("/api/admin/data");
  const a = AD.analytics;
  const tabs = [["dashboard","📊 Dashboard"],["orders",`📦 Orders (${a.pendingOrders})`],["funds",`💰 Funds (${a.pendingFunds})`],
    ["customers","👥 Customers"],["reviews","⭐ Reviews"],["catalog","🛠 Services"],["content","📝 Content"],
    ["control","🎛 Site Control"],["bot","🤖 Bot Q&A"]];
  let body = "";
  if (adminTab === "dashboard") body = `<div class="kpis">
    ${[["Visitors",a.visitors],["Page Views",a.pageViews],["Visitors (7d)",a.visitors7d],["Customers",a.customers],
       ["মোট Orders",a.orders],["আয় (confirmed)",tk(a.revenue)],["Pending Orders",a.pendingOrders],["Pending Funds",a.pendingFunds]]
      .map(x=>`<div class="kpi"><b>${x[1]}</b><span>${x[0]}</span></div>`).join("")}</div>
    <div class="card" style="margin-top:16px"><b>সবচেয়ে বেশি বিক্রি</b>
    ${a.topServices.map(x=>`<div class="liveRow"><div style="flex:1">${esc(x[0])}</div><b>${x[1]}টি</b></div>`).join("") || "<p>এখনো অর্ডার নেই</p>"}</div>
    <div class="card" style="margin-top:16px"><b>সাম্প্রতিক অর্ডার</b>${ordersTable(AD.orders.slice(0,8))}</div>`;
  if (adminTab === "orders") body = `<div class="card" style="overflow:auto"><table>
    <tr><th>Order</th><th>Customer</th><th>Service</th><th>টাকা / পেমেন্ট</th><th>স্ট্যাটাস</th><th>Action</th></tr>
    ${AD.orders.map(o=>`<tr><td><b>${esc(o.orderId)}</b><br><small>${ago(o.createdAt)}</small></td>
      <td>${esc(o.name)}<br>${esc(o.mobile)}<br><a href="${esc(o.link)}" target="_blank">লিঙ্ক</a></td>
      <td>${esc(o.serviceName)}<br>${o.quantity.toLocaleString()}</td>
      <td><b>${tk(o.amount)}</b><br>${esc(o.payMethod)} ${esc(o.trxId||"")}</td>
      <td><span class="badge ${badgeCls(o.status)}">${esc(statusBn[o.status]||o.status)}</span></td>
      <td><div class="row">
        ${o.status==="pending"?`<button class="btn small accent" onclick="adminOrder(${o.id},'confirmed')">✓ Confirm</button>
        <button class="btn small ghost" onclick="adminOrder(${o.id},'cancelled')">Reject</button>`:""}
        ${o.status==="confirmed"?`<button class="btn small" onclick="adminOrder(${o.id},'processing')">Processing</button>`:""}
        ${o.status==="processing"?`<button class="btn small accent" onclick="adminOrder(${o.id},'completed')">Complete</button>`:""}
        <button class="btn small ghost" onclick="if(confirm('Delete?'))adminPost('/api/admin/order-delete',{id:${o.id}})">🗑</button>
      </div></td></tr>`).join("")}</table></div>`;
  if (adminTab === "funds") body = `<div class="card" style="overflow:auto"><table>
    <tr><th>Customer</th><th>Amount</th><th>Method / TrxID</th><th>স্ট্যাটাস</th><th>Action</th></tr>
    ${AD.funds.map(f=>`<tr><td>${esc(f.name)}<br>${esc(f.mobile)}</td><td><b>${tk(f.amount)}</b>${f.fee?`<br>fee ${tk(f.fee)}`:""}</td>
      <td>${esc(f.method)}<br>${esc(f.trxId)}<br><small>${ago(f.createdAt)}</small></td>
      <td><span class="badge ${badgeCls(f.status)}">${esc(f.status)}</span></td>
      <td>${f.status==="pending"?`<button class="btn small accent" onclick="adminPost('/api/admin/fund-review',{id:${f.id},approve:true})">✓ Approve</button>
        <button class="btn small ghost" onclick="adminPost('/api/admin/fund-review',{id:${f.id},approve:false})">Reject</button>`:""}</td></tr>`).join("")}</table></div>`;
  if (adminTab === "customers") body = `<div class="card" style="overflow:auto"><table>
    <tr><th>Customer</th><th>Orders / খরচ</th><th>Balance</th><th>Action</th></tr>
    ${AD.customers.map(c=>`<tr><td><b>${esc(c.name)}</b><br>${esc(c.mobile)}${c.blocked?' <span class="badge red">Blocked</span>':""}</td>
      <td>${c.orderCount}টি · ${tk(c.spent)}</td><td><b>${tk(c.balance)}</b></td>
      <td><div class="row"><button class="btn small" onclick="adjustBal(${c.id})">+/- Balance</button>
      <button class="btn small ghost" onclick="adminPost('/api/admin/customer-block',{id:${c.id},blocked:${!c.blocked}})">${c.blocked?"Unblock":"Block"}</button></div></td></tr>`).join("")}</table></div>`;
  if (adminTab === "reviews") body = `
    <form class="card" onsubmit="adminAddReview(event)"><b>আসল রিভিউ যোগ করুন (WhatsApp-এ পাওয়া)</b>
      <label>নাম</label><input name="name" required><label>Star</label>
      <select name="stars"><option>5</option><option>4</option><option>3</option></select>
      <label>সার্ভিস</label><input name="service"><label>রিভিউ</label><textarea name="text" required></textarea>
      <button class="btn accent" style="margin-top:12px">Publish করুন</button></form>
    ${AD.reviews.map(r=>`<div class="card" style="margin-top:12px"><span class="stars">${"★".repeat(r.stars)}</span>
      <span class="badge ${badgeCls(r.status)}">${esc(r.status)}</span><p style="margin:8px 0">${esc(r.text)}</p>
      <b>${esc(r.name)}</b> · ${esc(r.service||"")} · ${ago(r.createdAt)}
      <div class="row" style="margin-top:10px">
      ${r.status!=="approved"?`<button class="btn small accent" onclick="adminPost('/api/admin/review-status',{id:${r.id},status:'approved'})">✓ Approve</button>`:""}
      ${r.status!=="rejected"?`<button class="btn small ghost" onclick="adminPost('/api/admin/review-status',{id:${r.id},status:'rejected'})">Reject</button>`:""}
      </div></div>`).join("")}`;
  if (adminTab === "catalog") body = `
    <form class="card" onsubmit="adminSaveService(event)"><b>নতুন সার্ভিস যোগ</b>
      <label>Platform</label><select name="platformId">${AD.platforms.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select>
      <label>নাম</label><input name="name" required><label>Rate /1K (৳)</label><input name="rate" type="number" required>
      <label>Min Qty</label><input name="minQty" type="number" value="100"><label>Max Qty</label><input name="maxQty" type="number" value="100000">
      <button class="btn accent" style="margin-top:12px">যোগ করুন</button></form>
    ${AD.platforms.map(p=>`<div class="card" style="margin-top:14px"><b style="color:${p.color}">● ${esc(p.name)}</b>
      <button class="btn small ghost" onclick="adminPost('/api/admin/platforms',{id:${p.id},active:${p.active===false}})">${p.active===false?"চালু করুন":"বন্ধ করুন"}</button>
      <table><tr><th>Service</th><th>Rate/1K</th><th>Min–Max</th><th></th></tr>
      ${AD.services.filter(s=>s.platformId===p.id).map(s=>`<tr><td>${esc(s.name)}${s.active===false?' <span class="badge red">off</span>':""}</td>
        <td>${tk(s.rate)}</td><td>${s.minQty.toLocaleString()}–${s.maxQty.toLocaleString()}</td>
        <td><button class="btn small" onclick="editService(${s.id})">Edit</button>
        <button class="btn small ghost" onclick="adminPost('/api/admin/services',{id:${s.id},active:${s.active===false}})">${s.active===false?"On":"Off"}</button></td></tr>`).join("")}
      </table></div>`).join("")}`;
  if (adminTab === "content") body = `
    <div class="card"><b>Payment নম্বর</b>${AD.payments.map(p=>`<label>${esc(p.name)}</label>
      <div class="row"><input id="pay${p.id}" value="${esc(p.number)}" style="flex:1">
      <button class="btn small" onclick="adminPost('/api/admin/payments',{id:${p.id},number:document.getElementById('pay${p.id}').value})">Save</button></div>`).join("")}</div>
    <form class="card" style="margin-top:14px" onsubmit="adminSavePremium(event)"><b>Premium সার্ভিস যোগ</b>
      <label>Title</label><input name="title" required><label>বিবরণ</label><textarea name="description"></textarea>
      <label>Price label</label><input name="priceLabel"><button class="btn accent" style="margin-top:12px">যোগ করুন</button></form>
    ${AD.premium.map(p=>`<div class="card" style="margin-top:10px"><b>${esc(p.title)}</b> · ${esc(p.priceLabel)}
      <button class="btn small ghost" onclick="if(confirm('Delete?'))adminPost('/api/admin/premium/delete',{id:${p.id}})">🗑</button>
      <p style="color:#666">${esc(p.description)}</p></div>`).join("")}
    <form class="card" style="margin-top:14px" onsubmit="adminSaveFaq(event)"><b>FAQ যোগ</b>
      <label>প্রশ্ন</label><input name="question" required><label>উত্তর</label><textarea name="answer" required></textarea>
      <button class="btn accent" style="margin-top:12px">যোগ করুন</button></form>
    ${AD.faqs.map(f=>`<div class="card" style="margin-top:10px"><b>${esc(f.question)}</b>
      <button class="btn small ghost" onclick="if(confirm('Delete?'))adminPost('/api/admin/faqs/delete',{id:${f.id}})">🗑</button>
      <p style="color:#666">${esc(f.answer)}</p></div>`).join("")}`;
  if (adminTab === "control") { const s = AD.settings;
    const tog = (k,label)=>`<label style="display:flex;justify-content:space-between;align-items:center;background:#fff7fa;border-radius:12px;padding:12px">
      ${label}<input type="checkbox" name="${k}" ${s[k]!=="0"?"checked":""} style="width:22px;height:22px"></label>`;
    body = `<form class="card" onsubmit="adminSaveControl(event)"><b>🎛 Site Control — সবকিছু এখান থেকে</b>
      ${tog("show_hero","Hero section")}${tog("show_platforms","Platforms")}${tog("show_live_orders","Live Orders section")}
      ${tog("show_bell","🔔 Bell + auto panel")}${tog("show_chatbot","🤖 AI Chatbot")}${tog("show_how","How to order")}
      ${tog("show_premium","Premium services")}${tog("show_faq","FAQ")}${tog("show_reviews","Reviews")}
      ${tog("announcement_on","Announcement banner")}
      <label>Announcement লেখা</label><input name="announcement" value="${esc(s.announcement)}">
      <label>Hero headline</label><input name="hero_headline" value="${esc(s.hero_headline)}">
      <label>Brand নাম</label><input name="brand_name" value="${esc(s.brand_name)}">
      <label>Tagline</label><input name="tagline" value="${esc(s.tagline)}">
      <label>Website</label><input name="website" value="${esc(s.website)}">
      <label>WhatsApp</label><input name="whatsapp" value="${esc(s.whatsapp)}">
      <label>Telegram</label><input name="telegram" value="${esc(s.telegram)}">
      <label>Email</label><input name="email" value="${esc(s.email)}">
      <label>Footer লেখা</label><input name="footer_text" value="${esc(s.footer_text)}">
      <label>Bell auto-open (second)</label><input name="bell_auto_open_seconds" type="number" value="${esc(s.bell_auto_open_seconds)}">
      <label>Add Funds extra fee %</label><input name="fund_fee_pct" type="number" value="${esc(s.fund_fee_pct)}">
      <label>Bot greeting</label><textarea name="chatbot_greeting">${esc(s.chatbot_greeting)}</textarea>
      <label>Bot bubble লেখা</label><input name="chatbot_bubble_text" value="${esc(s.chatbot_bubble_text)}">
      <button class="btn accent" style="width:100%;margin-top:16px">💾 Save করুন — সাথে সাথে live হবে</button></form>
    <div class="card" style="margin-top:14px"><b>Admin PIN বদলান</b>
      <div class="row" style="margin-top:10px"><input id="newPin" type="password" inputmode="numeric" placeholder="নতুন 4-6 সংখ্যার PIN" style="flex:1">
      <button class="btn" onclick="changePin()">বদলান</button></div>
      <button class="btn ghost" style="margin-top:14px" onclick="installApp()">📱 App Install করুন</button></div>`;
  }
  if (adminTab === "bot") body = `
    <form class="card" onsubmit="adminSaveQa(event)"><b>Bot-এর নিজস্ব প্রশ্ন-উত্তর যোগ</b>
      <label>প্রশ্ন</label><input name="question" required>
      <label>Keywords (comma দিয়ে)</label><input name="keywords" placeholder="delivery time, কতদিন">
      <label>উত্তর</label><textarea name="answer" required></textarea>
      <button class="btn accent" style="margin-top:12px">যোগ করুন</button></form>
    ${AD.qa.map(q=>`<div class="card" style="margin-top:10px"><b>${esc(q.question)}</b>
      <button class="btn small ghost" onclick="if(confirm('Delete?'))adminPost('/api/admin/qa/delete',{id:${q.id}})">🗑</button>
      <p style="color:#666">${esc(q.answer)}</p><small>Keywords: ${esc(q.keywords||"")}</small></div>`).join("")}`;
  return `<section><div class="row" style="justify-content:space-between;margin-top:16px">
    <h2>🔐 অ্যাডমিন প্যানেল</h2><div class="row">
    <button class="btn ghost small" onclick="go('home')">🌐 ওয়েবসাইট</button>
    <button class="btn small" onclick="adminLogout()">🔒 Lock / Logout</button></div></div>
    <div class="tabs">${tabs.map(t=>`<button class="${adminTab===t[0]?"on":""}" onclick="adminTab='${t[0]}';render()">${t[1]}</button>`).join("")}</div>
    ${body}</section>`;
}
async function adminLogin(e, hasPin){ e.preventDefault();
  const pin = $("#adminPin").value;
  if (!hasPin && pin !== $("#adminPin2").value) { $("#adminMsg").innerHTML = `<div class="err">দুই PIN মেলেনি</div>`; return; }
  try { await api(hasPin ? "/api/admin/login" : "/api/admin/setpin", { pin }); render(); }
  catch(err){ $("#adminMsg").innerHTML = `<div class="err">${esc(err.message)}</div>`; } }
async function adminLogout(){ await api("/api/admin/logout",{}); AD=null; render(); }
async function adminPost(path, body){ try { await api(path, body); H = await api("/api/home"); CAT = await api("/api/catalog"); render(); }
  catch(e){ alert(e.message); } }
const adminOrder = (id,status) => adminPost("/api/admin/order-status",{id,status});
function adjustBal(id){ const a = prompt("কত টাকা যোগ/বিয়োগ? (বিয়োগ হলে -100)"); if(a===null) return;
  adminPost("/api/admin/customer-adjust",{id,amount:Number(a),reason:prompt("কারণ (optional)")||""}); }
function editService(id){ const s = AD.services.find(x=>x.id===id);
  const rate = prompt(s.name+" — নতুন Rate /1K (৳)", s.rate); if(rate===null) return;
  const minQty = prompt("Min quantity", s.minQty); if(minQty===null) return;
  const maxQty = prompt("Max quantity", s.maxQty); if(maxQty===null) return;
  adminPost("/api/admin/services",{id,rate:Number(rate),minQty:Number(minQty),maxQty:Number(maxQty)}); }
async function adminSaveService(e){ e.preventDefault(); const f=new FormData(e.target);
  adminPost("/api/admin/services",{platformId:Number(f.get("platformId")),name:f.get("name"),rate:Number(f.get("rate")),
    minQty:Number(f.get("minQty")),maxQty:Number(f.get("maxQty")),tiers:[],note:"",active:true}); }
async function adminSavePremium(e){ e.preventDefault(); const f=new FormData(e.target);
  adminPost("/api/admin/premium",{title:f.get("title"),description:f.get("description"),priceLabel:f.get("priceLabel"),action:"whatsapp",active:true}); }
async function adminSaveFaq(e){ e.preventDefault(); const f=new FormData(e.target);
  adminPost("/api/admin/faqs",{question:f.get("question"),answer:f.get("answer")}); }
async function adminAddReview(e){ e.preventDefault(); const f=new FormData(e.target);
  adminPost("/api/admin/review-add",{name:f.get("name"),stars:Number(f.get("stars")),service:f.get("service"),text:f.get("text")}); }
async function adminSaveQa(e){ e.preventDefault(); const f=new FormData(e.target);
  adminPost("/api/admin/qa",{question:f.get("question"),keywords:f.get("keywords"),answer:f.get("answer"),active:true}); }
async function adminSaveControl(e){ e.preventDefault(); const f=new FormData(e.target); const out={};
  for (const k of ["show_hero","show_platforms","show_live_orders","show_bell","show_chatbot","show_how","show_premium","show_faq","show_reviews","announcement_on"])
    out[k] = f.get(k) ? "1" : "0";
  for (const [k,v] of f.entries()) if (!(k in out)) out[k]=v;
  await adminPost("/api/admin/settings", out); alert("✅ Save হয়েছে — ওয়েবসাইটে live!"); }
async function changePin(){ try { await api("/api/admin/changepin",{pin:$("#newPin").value}); alert("✅ PIN বদলে গেছে"); }
  catch(e){ alert(e.message); } }

// ---------- render ----------
function go(v){ view=v; if(v==="admin") history.replaceState(null,"","/admin");
  else if(location.pathname.startsWith("/admin")) history.replaceState(null,"","/");
  render(); window.scrollTo(0,0); }
async function render(){
  clearInterval(arcTimer);
  let body = "";
  try {
    if (view==="home") body = homeHtml();
    else if (view==="order") body = orderHtml();
    else if (view==="payment") body = paymentHtml();
    else if (view==="success") body = successHtml();
    else if (view==="login") body = loginHtml();
    else if (view==="profile") body = await profileHtml();
    else if (view==="myorders") body = await myordersHtml();
    else if (view==="wallet") body = await walletHtml();
    else if (view==="addfunds") body = await addfundsHtml();
    else if (view==="admin") body = await adminHtml();
  } catch(e){ body = `<section><div class="err">${esc(e.message)}</div></section>`; }
  $("#app").innerHTML = header() + `<main>${body}</main>` + fabs();
  if (view==="addfunds" && ME) loadFundHistory();
  if (view==="home") bindArc();
  if (view==="home" && S().show_hero!=="0")
    arcTimer = setInterval(()=>{ if(Date.now()<arcPauseUntil || document.querySelector(".chat") || document.querySelector(".drawer")) return;
      arcIdx=(arcIdx+1)%H.platforms.length; refreshArc(); }, 2600);
}
boot().catch(e => { $("#app").innerHTML = `<p style="text-align:center;padding:60px">লোড হয়নি: ${esc(e.message)}</p>`; });
