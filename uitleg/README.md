# Diensten

## Traefik
### algemeen doel
Traefik wordt gebruikt als reverse-proxy voor dit project. Traefik laat ons tegelijkertijd ook toe om basicAuth te gebruiken zodat we services die het nodig hebben kunnen voorzien van een login. (deze zetten we dan ook in de .gitignore zodat deze niet mee gestuurd worden naar github :D. )
Naast gebruikt te worden als reverse-proxy en basic-auth baseline is Traefik ook wat we gaan koppelen aan onze tailscale om alle andere services publiek te maken.
### motivatie
Traefik is de reverse proxy techniek die we in de theorie/Labo's gezien hebben dus het is redelijk rechtoe rechtaan dat dit ook de eerste/beste keuze is voor deze principes toe te passen in mijn project.

### technische opmerkingen
Traefik is de enige dienst die poorten 80 en 443 van de host openzet. Alle andere webdiensten worden door Traefik ontdekt via Docker-labels. HTTP-verkeer op poort 80 wordt doorgestuurd naar het HTTPS-entrypoint op poort 443.

Het dashboard is bereikbaar via `traefik.localhost` en vereist toegang via de Basic Auth-middleware `my-auth`. De gebruikersgegevens staan in het bestand `traefik/userfile`; het bestand wordt alleen-lezen in de Traefik-container gemount. Het TLS-entrypoint gebruikt een eigen gecertificeerd lokaal setup, waarbij het certificaat en de sleutel in `certs/` worden opgeslagen.

## Jellyfin
### algemeen doel
Jellyfin is een "home-theater" site met zijn eigen vorm van authenticatie. het laat ons toe om een mooie UI te voorzien aan een bundel .mp4 files die we meegeven en deze te ordenen op: type(series/film), genre, etc.. 
### motivatie
Ik wil al een heel tijdje een eigen home-theater om films en series op te bewaren en te delen met vriendin. Door deze service op te zetten zouden mijn vriendengroep en ik al onze favoriete films/series verzamelen en op een gecentraliseerde plek hebben staan die wat ge-ordened en handig te navigeren is ten opzichte van een folder met 100+ .mp4 files in zonder goede benaming. 

### technische opmerkingen
Jellyfin gebruikt de versie `12.4` en draait als root om voldoende rechten te hebben voor toegang tot bestanden en configuratie. De mediabestanden uit `jellyfin_media/` worden als `/media/movies` gemount en zijn in de container alleen-lezen. We kunnen op de service zelf ook meerdere folders declareren (vb. `/media/series`) om te sorteren.

De persistente configuratie, database en metadata staan in `jellyfin_media/config`, gemount op `/config`. De Jellyfin-webpoort `8096` wordt niet rechtstreeks gepubliceerd, maar intern via Traefik aangeboden onder `jellyfin.localhost`. Het domein gebruikt HTTPS en dezelfde Basic Auth-middleware als de andere beveiligde diensten.

## Pokedex
### algemeen doel
Pokedex is een single-page-application angular website die verbonden is met een MongoDB Database. Origineel gemaakt in 2024 voor het vak web frameworks, deze website is ge-refurbished om wat meer up-to-date descripties te hebben en wat handiger te navigeren zijn.
### motivatie
Ik ben een hele grote pokemonfan! Ik ben de laatste tijd redelijk wat bezig met pokemon waar ik meestal wat meer info nodig heb over bepaalde pokemon (statistieken, zwakheden, types, etc..) waar deze website nu zeer handig voor is! De website had origineel een standaard .JSON file om alle pokemondata op te slagen maar ik heb dit veranderd naar MongoDB Om het makkelijker te maken om nieuwe pokemon generaties toe te voegen in de toekomst! (momenteel bevat dit enkel nog de originele 151) 

### technische opmerkingen
De Pokedex bestaat uit drie containers:

- MongoDB 9 bewaart de Pokémon-documenten in het named volume `mongodb-data`.
- Express 5 en Mongoose 9 vormen de API op poort 3000.
- Angular 18 wordt tijdens de build gecompileerd tot statische bestanden en vervolgens door Nginx op poort 80 geserveerd.

De Angular-app gebruikt het relatieve API-pad `/api/pokemon`. De Nginx-configuratie stuurt `/api/` door naar `http://api:3000`; de API hoeft daardoor geen publiek poortmapping te hebben. Angular-routes die niet overeenkomen met een bestand worden via `try_files` teruggestuurd naar `index.html`.

De frontend-Dockerfile is een **multi-stage build**!!: Node wordt gebruikt om de orignele build te doen (typescript bestanden om te zetten naar HTML). Daarna gebruiken we een Nginx service om de HTML pagina(s) uit de `/dist` folder te halen en de HTML te tonen aan de gebruiker.

MongoDB is alleen toegankelijk via `127.0.0.1:37017` op de host en vertaalt naar poort 27017 in de container. De API gebruikt in Docker het interne adres `mongodb://mongodb:27017/pokemon` via `MONGO_URL`. De API start pas na MongoDB dankzij `depends_on`.
(poort 37017 wordt gebruikt omdat er problemen waren met de orignele poort te gebruiken. De snelste omweg om dit probleem te verhelpen was de poort te veranderen.)

## Portfolio
### algemeen doel
De Portfolio service dient om een persoonlijke website op te zetten waar ik projecten en info over mezelf zou kunnen tonen. Een website hiervoor maken i.p.v een Linkedin/Standaard CV is een leuke "unieke" manier om aan geïnteresseerde te tonen wat ik allemaal al gedaan heb in mijn carriëre! Ik zou hier in de toekomst graag ook nog buttons/tabs insteken waar ik meer uitleg geef over speciale dingen die ik al gedaan heb.
### motivatie
Zelf een website hebben waar je op een meer unieke manier achievements/milestones in mijn carriëre kan tonen kan zeer handig zijn om mogelijks recruiters aan te trekken voor een job te vinden. Het is ook een mooie plek om mogelijks een blog bij te houden "on te side". 
### technische opmerkingen
Het portfolio is een zelfstandige HTML/CSS/JavaScript-pagina in `portfolio/index.html`. De officiële Nginx 1.31.8-image serveert deze map rechtstreeks via een bind mount op `/usr/share/nginx/html`.

De pagina is bereikbaar via `portfolio.localhost` achter Traefik's HTTPS-entrypoint en Basic Auth-middleware. Er zijn geen applicatiecontainers of databases nodig voor deze dienst.

## Borg UI
### algemeen doel
Borg is de backup-service die ik gebruikt voor dit project. Momenteel houdt het de configuraties bij van Jellyfin (de login data, etc.. Niet de filmpjes zelf). 
### motivatie

### technische opmerkingen
Borg UI wordt gestart met `ainullcode/borg-ui:latest` en maakt gebruik van named volumes voor de Borg-data en cache. Het Brussels tijdzonepad `Europe/Brussels` en de gebruikersgroepen `PUID=1000` en `PGID=1000` worden meegegeven aan de container.

De volledige projectmap wordt gemount op `/local/project` en `borg-repos/` op `/local/repos`, zodat Borg configuratie en back-ups van het project kan beheren. De interface draait intern op poort 8081 en is bereikbaar via `borg.localhost` met HTTPS en Basic Auth.

# Deployment
Het volledige systeem wordt vanuit de hoofdmap van het project met Docker Compose gestart:

```powershell
tailscale funnel -bg 8080 (poort van traefik!)
docker compose up -d --build
docker compose ps
```

## Van lokaale deployment naar tailscale:

De dependencies worden automatisch gebouwd bij compose up. 

Traefik detecteert draaiende containers via de Docker socket en maakt de routers op basis van de labels in `docker-compose.yml`. Het systeem verwacht de lokale hostnamen `traefik.localhost`, `jellyfin.localhost`, `pokedex.localhost`, `portfolio.localhost`, `borg.localhost` en `uitleg.localhost`. De HTTP-poort 80 wordt doorverwezen naar HTTPS op poort 443. De lokale TLS-certificaten staan in `certs/`; voor een productieomgeving moeten deze worden vervangen door geldige certificaten.

Alle compose-services draaien in het Compose-netwerk. De Pokedex-API gebruikt de Docker-servicenaam `mongodb` als databasehost, terwijl MongoDB zelf alleen gebonden is aan de lokale hostinterface. De Angular-container stuurt API-verzoeken intern door naar de Express-container. Persistentie wordt geregeld via het named volume `mongodb-data`, de Borg-volumes `borg_data` en `borg_cache`, en bind mounts voor Jellyfin-configuratie, mediabestanden en projectdata.

Het deployment wordt momenteel lokaal aangeboden via de `.localhost`-domeinen en Traefik; er is geen VPS, externe reverse-proxy of CI/CD-deployment in de bestaande configuratie opgenomen.

## Funnel

commands:
``` 
    tailscale funnel --bg --https=443   http://127.0.0.1:8080   # general
    tailscale funnel --bg --https=8443  http://127.0.0.1:8082   # borg
    tailscale funnel --bg --https=10000 http://127.0.0.1:8083   # pokedex

    tailscale funnel status
```
Guide:
https://tailscale.com/docs/features/tailscale-funnel 

Hoe? Elke URL Veranderen van Localhost.<service> naar 
`- traefik.http.routers.jellyfin-funnel.rule=Host(<machine>.<tailnet>.ts.net) && PathPrefix(/jellyfin)`


1. Funnel enabelen op het tailnet
2. IP zoeken dat ons gegeven wordt via de funnel
3. IP instellen in dockerhub
4. 

We zeggen "website moet gelijk zijn aan *.ts.net && moet eindigen met de prefix "..."

!!!!!!! 

## belangrijke notities over funnel

links:
Jellyfin:   https://berre-laptop.taila58ede.ts.net/jellyfin/
Portfolio:  https://berre-laptop.taila58ede.ts.net/portfolio/
Uitleg:     https://berre-laptop.taila58ede.ts.net/uitleg/
Borg UI:    https://berre-laptop.taila58ede.ts.net:8443/
Pokédex:    https://berre-laptop.taila58ede.ts.net/pokedex/

Apps die onder een URL-pad zoals /pokedex/ worden aangeboden, moeten dat basispad kennen om browserroutes en relatieve verwijzingen naar bestanden goed op te bouwen. De reverse proxy moet hetzelfde pad routerneren en soms verwijderen voordat het verzoek de container bereikt. Als app en proxy niet overeenkomen, kunnen bestanden of routes op het verkeerde pad worden opgevraagd en 404 geven. 
* Niet elke service heeft daarvoor een eigen base-URL-instelling nodig.

Borg-UI heeft zelf geen base-url dus daar lopen we op een probleem. Borg verwacht zijn files via op root hoogte "/". Om dit op te lossen hebben we Borg op een aparte funnel geplaatst onder poort 8443 (kan ook poort 10000 zijn, 443, de derde tailscale poort gebruiken we al :) )

Een voordeel door dit te doen is dat we degelijk onze service kunnen bereiken zonder de nood aan een base-url maar nadelig is wel dat borg nu niet mooi een /... prefix krijgt om bezocht te worden maar alleen de poort.

### Waarom een base URL?

Met een base URL bedoelen we hier het pad waaronder een app publiek bereikbaar is, bijvoorbeeld `/pokedex/`. De frontend gebruikt dat basispad om browserroutes en relatieve links naar bestanden op te bouwen. Traefik routeert verzoeken op dat pad; de reverse proxy kan het prefix daarna eventueel verwijderen voordat het verzoek de container bereikt. Zonder overeenkomende base URL en proxyroute kunnen bestanden of app-routes op de verkeerde plek worden opgevraagd en een 404 geven. Absolute paden zoals `/api/...` vallen niet automatisch onder de base URL en hebben een eigen proxyroute nodig.

De Pokedex gebruikt `/pokedex/` als Angular-basepad. Alleen een Traefik `PathPrefix` instellen is niet genoeg: de frontend en interne Nginx-configuratie moeten dat pad ook goed afhandelen.
