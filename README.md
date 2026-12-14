# Kostka 3×3 – PWA pro iPhone

Toto je samostatná, instalovatelná webová aplikace (PWA). Nevyžaduje přihlášení do ChatGPT ani backend.

https://martinhrncir.github.io/rubik-cuber/


## Co obsahuje
- 3D simulátor kostky 3×3 s ovládáním U, D, L, R, F, B a opačnými tahy
- otáčení pohledu tažením prstem nebo myší
- zamíchání, krok zpět a reset
- samostatná sekce F2L trenéra se všemi 41 standardními případy v kategoriích CFOP
- krokový průvodce s plynulou animací otáčení vrstev na 3D kostce, 3D výchozí stavy a přehrání řešení
- procvičování tlačítky U/D/L/R/F/B a speciálními tahy M/r/y, krok zpět, kontrola dokončení a ukládání zvládnutých případů
- tři původní tréninkové úkoly: F/F′, vložení hrany do středu, základní F2L
- stopky se sedmi fázemi a meziměřeními
- osobní rekord celkem i rekordy jednotlivých fází
- zrušení rozpracovaného pokusu bez zápisu do rekordů
- možnost dokončit měření bez započítání do osobních rekordů
- export a import rekordů ve formátu JSON
- offline cache přes Service Worker

## Důležité
PWA musí být dostupná přes HTTPS (nebo localhost). Samotný ZIP se do iPhonu neinstaluje – nejprve se musí nahrát na webový hosting.

## Instalace na iPhone
1. Otevři nasazenou adresu v Safari.
2. Klepni na **Sdílet**.
3. Vyber **Přidat na plochu**.
4. Potvrď **Přidat**.

Po prvním načtení může aplikace fungovat i bez připojení k internetu. Pro první instalaci a načtení souborů je internet potřeba.

## Nasazení na statický hosting
Nahraj celý obsah této složky (ne samotnou nadřazenou složku) na statický HTTPS hosting, například GitHub Pages, Cloudflare Pages nebo Netlify. Nepřejmenovávej `manifest.webmanifest` ani `sw.js`.

## Možnost hostování v Home Assistantu
Pokud chceš aplikaci provozovat na vlastním Home Assistantu:
1. Zkopíruj obsah této složky do `/config/www/kostka/`.
2. Otevři `https://ADRESA-TVÉHO-HA/local/kostka/`.
3. Na iPhonu v Safari použij **Sdílet → Přidat na plochu**.

Adresu nahraď vlastní veřejnou HTTPS adresou Home Assistantu. Pokud máš aplikaci dostupnou jen doma, bude fungovat jen při přístupu do domácí sítě nebo přes VPN.

## Rekordy
Rekordy se ukládají do úložiště konkrétního prohlížeče a domény. Při přesunu na novou adresu se samy nepřenesou. Ve staré verzi je případně nejprve exportuj, pokud k ní máš přístup, a v nové verzi je naimportuj.
