# GrandHub
GrandHub — studentlerdi stipendiyalar, mentorlar hám jasalma intellektke tiykarlanǵan kórsetpeler menen baylanıstıratuǵın global bilimlendiriw platforması.

## Hozirgi holat

Bu repo hozircha platformaning dastlabki **frontend demosidir**. Ishlaydigan qism: bosh sahifa va tugma orqali ochilib-yopiladigan animatsion xabar. Stipendiyalar katalogi, mentorlar, AI tavsiyalar, ro‘yxatdan o‘tish, backend va ma’lumotlar bazasi hali yaratilmagan.

Texnologiyalar: React 18, TypeScript, Vite 8, Tailwind CSS 4 va Framer Motion. Sayt statik fayllar sifatida deploy qilinadi. Hozirgi versiya uchun environment variable yoki maxfiy kalit kerak emas.

## Lokal ishga tushirish

Node.js 22.12+ yoki 24 LTS tavsiya qilinadi; Node.js 20.19+ ham qo‘llab-quvvatlanadi.

```bash
npm ci
npm run dev
```

```bash
npm run typecheck
npm run build
npm run preview
npm audit
```

`build` avval TypeScript tekshiruvini bajaradi, keyin natijani `dist/` papkasiga yozadi. Paket versiyalari `package-lock.json` bilan qayta tiklanadigan tarzda saqlanadi.

## Vercel

GitHub reposini Vercel loyihasiga ulang va production branch sifatida `main` ni tanlang. `vercel.json` quyidagi sozlamalarni belgilaydi:

- Framework: Vite
- Install: `npm ci`
- Build: `npm run build`
- Output: `dist`
- Root directory: repo ildizi

## Texnik tahlil va tuzatishlar

Boshlang‘ich commit: `0c6e88a`.

| Topilgan muammo | Tuzatish |
| --- | --- |
| `index.html` yo‘q, Vite kirish nuqtasi mavjud emas | HTML kirish fayli, til, viewport va sahifa metama’lumotlari qo‘shildi |
| `src / App.tsx` va `src/src/index.css` importlarga mos emas | Fayllar `src/App.tsx` va `src/index.css` ga ko‘chirildi |
| Tailwind 4 build integratsiyasi yo‘q | Rasmiy `@tailwindcss/vite` plagini ulandi |
| `AnimatePresence` oddiy `div` bilan haqiqiy animatsiya bermaydi | `motion.div` va kirish/chiqish animatsiyasi qo‘shildi |
| TypeScript tekshiruvi va lockfile yo‘q | Strict `tsconfig`, tip paketlari, build ichida typecheck va npm lockfile qo‘shildi |
| Tugma holati yordamchi texnologiyalarga berilmaydi | `aria-expanded`, `aria-controls`, live region, fokus va reduced-motion qo‘llovi qo‘shildi |
| Ishlatilmaydigan UI kutubxonalari bor | Import qilinmagan beshta dependency olib tashlandi |
| Vercel sozlamalari va yo‘riqnoma yo‘q | Build konfiguratsiyasi va ushbu hujjat qo‘shildi; `.vercel/` Git’dan chiqarildi |

### Arxitektura va cheklovlar

- `src/main.tsx`: React ilovasini DOM’ga ulaydi.
- `src/App.tsx`: mahalliy React state bilan demo xabarini boshqaradi.
- `src/index.css`: Tailwind va asosiy rang/fokus qoidalari.
- `vite.config.ts`: React/Tailwind build plaginlari va import aliaslari.
- API so‘rovlari, sessiyalar, foydalanuvchi ma’lumotlari yoki doimiy saqlash mavjud emas. Sahifa yangilanganda demo holati tiklanadi.
- Ko‘rib chiqilgan manba fayllarida credential topilmadi. Bu mustaqil to‘liq xavfsizlik auditi degani emas.

### Keyingi mahsulot bosqichlari

1. Stipendiya ma’lumotlari modeli, tekshirilgan manbalar, qidiruv va filtrlar.
2. Autentifikatsiya, foydalanuvchi profili va server tomonida ruxsat nazorati.
3. Mentor profillari, uchrashuvlar va admin moderatsiyasi.
4. Server orqali AI integratsiyasi, so‘rov limitlari va xarajat nazorati.
5. Ma’lumotlar bazasi migratsiyalari, API/integratsion testlar va monitoring.

Build sozlamalari [Vite](https://vite.dev/guide/) va [Tailwind Vite integratsiyasi](https://tailwindcss.com/docs/installation/using-vite) hujjatlariga moslashtirildi.

## Manba va litsenziya

Asl loyiha: [utebaevabdirasul-sudo/GrandHub](https://github.com/utebaevabdirasul-sudo/GrandHub).
MIT litsenziyasi va asl muallifning copyright yozuvi `LICENSE` faylida saqlangan.
