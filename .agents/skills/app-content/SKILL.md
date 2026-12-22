---
name: app-content
description: Use for any content work in this app - researching, writing, extending, correcting or reviewing its competencies, chapters, pages, rounds, questions, exercises, figures, terms or sources. This app's own content decisions; they take precedence over the generic lernapps content skills. Load it before you change any content.
---

# Content guide of this app

Explainer „Bewegung und Kraft" (Physik, Strang `physik/mechanik`), Issue lernapps/apps#367, Epic #376. Deutsch, nur ein
Sprachbaum. Erste Version: alle 21 Bausteine der Karte, acht Kapitel.

## Curriculum

- Deutschland, Sekundarstufe I, Klassen 5 bis 10. Die Karte `https://lernapps.net/apps/map/physik.json` gibt Stufe und
  Reihenfolge; ein Lehrplan wird nicht gebraucht (`map/physik.yaml` nennt KMK, HE, BY, NW je Baustein).
- Messen (5-6), Geschwindigkeit (7-8), alles andere 9-10.
- Rechnen mit dem Ortsfaktor g = 10 N/kg (Erde), 1,6 N/kg (Mond), 3,7 N/kg (Mars), gerundet. Jede Seite, die rechnet,
  sagt das.

## Competencies

Eine Seite je Baustein, Ordner = Kapitel, Seiten-ID = Baustein-ID außer wo anders vermerkt.

Reihenfolge in `src/app.yaml`: messen, geschwindigkeit, darstellen, kraefte, umformen, bewegung-kraft, masse-gewicht,
fall-wurf.

1. `messen`: strecke-und-zeit-messen (`strecke-zeit`), masse
2. `geschwindigkeit`: geschwindigkeit, geschwindigkeit-berechnen
3. `darstellen`: geschwindigkeitsaenderung, bewegungsdiagramme
4. `kraefte`: kraft-wirkungen, kraft-darstellen, wechselwirkungsprinzip, reibung
5. `umformen`: hebel, rollen-flaschenzug, goldene-regel
6. `bewegung-kraft`: kraefte-zusammensetzen, kraft-aendert-geschwindigkeit, traegheitsprinzip
7. `masse-gewicht`: gewichtskraft, gewichtskraft-berechnen
8. `fall-wurf`: beschleunigung, freier-fall, waagerechter-wurf

Die Seiten-ID ist die Baustein-ID, nur `strecke-zeit` heißt kürzer.

Reihenfolge nach `requires`: freier Fall braucht die Gewichtskraft, der waagerechte Wurf den freien Fall und das
Trägheitsprinzip. Kein Recap: kein Baustein verlangt etwas außerhalb des Strangs.

## Content structure

- Eine Seite hat die Abschnitte `einstieg` (eine Aufgabe oder Spur zum Handeln vor der Erklärung), `erklaerung`
  (Text, Figur, „Merke"-Hinweis), bei Bedienkomponenten `ausprobieren`, und `uebung`.
- `uebung` hat mindestens vier Übungen verschiedener Art und geht vom Wiedererkennen über das Anwenden zu einer neuen
  Lage. Mindestens ein `generated`-Block oder eine Aufgabenkomponente, mindestens eine Frage mit Optionen.
- Kein Text über 350 Wörter; ein Text höchstens vier Blöcke lang; Figur oder Übung unter den ersten vier Blöcken.
- Du-Form, kurze Sätze, Alltag der Klasse.

## Terminology

- Bewegungsspur: Stroboskopbild, Punkte in gleichen Zeitabständen. Takt: Zeit zwischen zwei Punkten.
- Kraftpfeil (Länge = Betrag, Richtung, Angriffspunkt), Gewichtskraft (nicht „Gewicht"), Masse in kg, Ortsfaktor g,
  Geschwindigkeit v, Beschleunigung a, Kraft F in N.
- „Kraft mal Weg" in N·m ohne den Namen „Arbeit": der Baustein fehlt auf der Karte (Issue #679).
- Gemieden: „Gewicht" für die Masse, „Schwerkraft" als Name für die Gewichtskraft, „Kraft verbrauchen".

## Exercise patterns

Siehe Tabelle unten. Harte Bedingung des Owners (Regel `exercise-needs-the-page` wie ein Fehler):

- Keine Übung, auch nicht die erste, ist aus Alltag, Titel oder absurden Optionen lösbar. Falsche Optionen und
  `mistakes` sind echte Fehlvorstellungen der Stufe („schwer fällt schneller", „ohne Kraft bleibt es stehen",
  „größer gewinnt", „Rolle spart immer Kraft").
- Werte liegen nah beieinander, sodass Schätzen nicht entscheidet (6 m/s gegen 20 km/h, nicht 100 km/h gegen 15 km/h).
- Zu jedem `generated`-Block gehören naive Löser in `test/naiv/<kapitel>.ts` (Standardexport: Block-ID → Löser oder
  Liste von Lösern, Alltagsregel als Kommentar: Alltag, Dreisatz, erste oder größte Zahl); `test/naiv.test.ts` verlangt
  je Löser mindestens 70 % falsche Antworten auf den Seeds 1 bis 67, schlägt fehl, wenn ein Block keinen Löser hat, und
  prüft, dass keine feste Antwort und nicht die größte Zahl der Aufgabe bei mehr als 30 % der Seeds stimmt.
  Aufgabenkomponenten testen ihre Löser selbst.
- Jede Falle, die eine Aufgabe stellt (Minute als 100 s, Zaunpfahl, Nullpunkt, Gewichtsstück links, Abstände statt
  Punkte, Zuglänge im Tunnel, Anfangstempo, freies Seilende, zwei Lasten auf einer Seite, Kästchen statt Newton), lehrt
  die Seite vorher in Text, Beispiel oder Merke.
- Mindestens 67 verschiedene Aufgaben je Generator, wo er mehr hergibt; eine Auswahl hat mindestens vier etwa gleich oft
  richtige Antworten, sonst wird sie eine Zahl.
- Rückmeldungen nennen den Fehler und den Gedanken der Seite, nie das Ergebnis, auch nicht als „nicht X“.
- Laientest: frischer Prüfer, kennt nur die Karten-Voraussetzungen, Bericht `.vibe/laientest.md`.

| Muster | Form | Fest | Variabel |
|---|---|---|---|
| Rechnen mit Einheit | `generated` | Aufbau, Formel, Einheit | Werte aus nahen Bereichen, `mistakes` je Fehlvorstellung (Beispiel: `src/geschwindigkeit/geschwindigkeit-berechnen.yaml`) |
| Vorhersage-Bühne | `BuehneAufgabe` | Szene aus `Mechanik.ts` | Tempo, Winkel, Ort, Takt je Seed |
| Ablesen | `MessgeraetAufgabe` | Skala | Wert, Anfang der Skala |
| Diagramm lesen | `DiagrammAufgabe` | Bewegung aus Abschnitten | Abschnitte, Frage |
| Pfeile setzen | `KraefteAufgabe` | Maßstab, Körper | Beträge, Richtungen |
| Kraftwandler | `KraftwandlerAufgabe` | Wippe, Flaschenzug | Lasten, Abstände, tragende Seile |
| Fehlvorstellung | `single-choice`, `true-false` | Frage aus der Stufe | Optionen mit `info` |

## Figures

- Alle Figuren sind Komponenten aus `src/components/` (SVG mit den Farbvariablen des Explainers, keine eigenen Farben;
  Bedeutung durch Form, Strich und Beschriftung). Ohne JavaScript stehen `nojs` und `describe`.
- Rechenkern `src/components/Mechanik.ts`: feste Zeitschritte (DT = 0,01 s), ohne Zufall; Anzeige und Prüfung rechnen
  mit demselben Code. g = 10, 1,6 und 3,7 N/kg. Hilfsdateien: `Messen.ts` (Messgeräte), `Kraefte.ts` (Kraefteplan),
  `Diagramm.ts`, `WandlerRechnung.ts` (Kraftwandler).
- Fünf Anzeigekomponenten, zum Ausprobieren, mit `nojs` (Props und Beispiele stehen im Kopfkommentar jeder `.vue`):
  `Bewegungsbuehne` (Körper fliegt oder gleitet, Bewegungsspur, Lineal, Pfeile), `Kraefteplan` (tauziehen, pfeilpaar,
  gewicht, feder, parallelogramm, reibung), `Diagramm` (s-t und v-t mit Zeitregler), `Messgeraet` (massband, stoppuhr,
  waage, kraftmesser, lichtschranke), `Kraftwandler` (wippe, hebel, feste-rolle, lose-rolle, flaschenzug).
- Aufgabenkomponenten (senden `answer`, Prüfen macht der Explainer); jede `art` hat mehrere naive Löser (`naiv` und
  `naiveLoeser(art)` in der `.ts`), von denen jeder im Test auf mindestens 70 % der Seeds 1 bis 67 falsch liegt; keine
  richtige Antwort kommt bei mehr als 30 % der Seeds vor:
  - `BuehneAufgabe`: spuren, tempo, landepunkt, kraft, aenderung, beschleunigung, fall
  - `KraefteAufgabe`: pfeil, ergebnis, gleichgewicht, gegenkraft, reibung, parallelogramm
  - `DiagrammAufgabe`: weg-ablesen, tempo-ablesen, zuordnen, geschichte, beschleunigung-ablesen
  - `MessgeraetAufgabe`: massband, stoppuhr, waage, kraftmesser, lichtschranke
  - `KraftwandlerAufgabe`: wippe, hebel, seile, seilweg, rolle, zugkraft
- Echtzeit: Animationen laufen mit der Uhr (`performance.now()`), nie schneller als die Wirklichkeit (ein Punkt nach
  einem Takt, der Körper legt in 1 s sein Tempo zurück). Nach „Prüfen“ führen Aufgaben den Vorgang vor, die Lösung bleibt
  stehen. Bei `prefers-reduced-motion` steht das Standbild aller Punkte. Test: `Mechanik.test.ts` (Echtzeit).
- Die Zahlen einer Aufgabe mit Zeichnung stehen in der Zeichnung (Skala, Zeit- und Ortsmarken), nicht im Aufgabentext.
- Jede Komponente bleibt unter 20 kB gzip.
- Prüfen bei 360 px: nach `npx vp build` lädt `.vibe/werkzeug/ueberlappung.mjs` jede Seite mit jeder Aufgabennummer und
  meldet Beschriftungen, die sich überlappen oder über den Rand ragen (`CHROMIUM=<Pfad> node .vibe/werkzeug/ueberlappung.mjs
  dist [seite]`); `.vibe/werkzeug/teile.mjs` macht Bilder jeder Komponente einer Seite. Pfeile gegen Text prüft nur das Auge.

## Komponenten: Einführung, Bedienung, Begriffe

Jede Anzeigekomponente wird beim **ersten Einsatz** mit einer kleinen Geschichte eingeführt, in einem Text direkt davor:
(1) eine Szene in zwei bis drei Sätzen („Stell dir vor, …“), (2) was man sieht, (3) was man bedient und worauf man
achtet. Später steht nur (3), mit denselben Wörtern wie hier. Die Aufgabenkomponenten zeigen dieselbe Zeichnung und
heißen dort genauso. Was eine Komponente zeigen kann, kommt auf der Seite nur vor, wenn die Seite es nutzt (`zeigen`,
`stellbar`): keine Legende, kein Regler, keine Größe, die der Text nicht braucht.

Allgemein: Regler heißen „Größe: **Wert** Einheit“ (zum Beispiel „Takt: **0,5** s“). Ein Knopf, der einen Vorgang
startet, heißt „Los“, während er läuft „Neu starten“; ist das Bild schon fertig, heißt er „Noch einmal ablaufen“. Die
Aufgaben haben keinen eigenen Knopf: nach „Prüfen“ läuft der Vorgang von selbst ab, in Echtzeit.

| Komponente | Einführung (Seite, Geschichte) | Bedienung | Begriffe | Beschriftung im Bild |
|---|---|---|---|---|
| `Messgeraet` | `messen/strecke-zeit`: Spielzeugautos auf dem Schulflur, gemessen mit Maßband und Stoppuhr. Neue Geräte mit eigener Szene: Zeigerwaage (`messen/masse`, Mehl für einen Kuchen abwiegen), Lichtschranke (`geschwindigkeit/geschwindigkeit-berechnen`, Sportfest ohne Handstoppen) | Regler „Ende des Gegenstands“, „Zeit: **Wert** s“, „Masse“, „Masse rechts“ (Balkenwaage), „Kraft“, „Tempo“, „Abstand“; Stoppuhr: „Start“, „Stopp“, „Auf 0 stellen“; Lichtschranke: „Los“ / „Neu starten“ / „Noch einmal ablaufen“ | Maßband, Strich, Wert eines Strichs („ein Stück mehr als Striche“), Länge = Ende minus Anfang; Stoppuhr mit Sekundenzeiger und Minutenzähler (keine Ziffernanzeige), Dauer = Stopp minus Start; Zeigerwaage, Balkenwaage, Gewichtsstück, Körper; Kraftmesser, Nullpunkt; Lichtschranke, Uhr 1 und Uhr 2 | Skala mit Einheit („cm“, „m“, „s“, „kg“, „N“); „Gegenstand“; „Minutenzähler in min“ (0 bis 10); „Körper“ oder der Name des Körpers; „Gewichtsstücke in g“; „Uhr 1 (Schranke 1), Zeit in s“; Aufgaben mit zwei Bildern: „Beim Start“ / „Beim Stopp“, „Ohne Last“ / „Mit dem Körper“ |
| `Bewegungsbuehne` | `messen/strecke-zeit`: ein Auto fährt nachts an einer Kamera vorbei, die in gleichen Zeitabständen blitzt | Regler „Takt“, „Tempo“, „Winkel“, „Höhe“, „Masse“, „Zugkraft“ (oder `zugText`, z. B. „Antrieb“); Auswahl „Ort“, „Boden“; Knopf „Los“ / „Neu starten“ / „Noch einmal ablaufen“; Aufgaben: „Dein Tipp in m“ | Bewegungsspur, Punkt, Takt (Zeit zwischen zwei Punkten), Abstand (Abstände zählen, nicht Punkte), Meterskala | Zeiten über ihrem Punkt („0,5 s“), Meterskala mit kleinen Strichen und „m“, Pfeile mit Namen der Kraft |
| `Kraefteplan` | `kraefte/kraft-wirkungen`: ein Expander mit Stahlfedern im Sportunterricht | Regler „Kraft“, „Kraft von A“, „Kraft von B“, „Kraft F1“, „Kraft F2“, „Masse“, „Masse von B“, „Winkel“, „Zugkraft“; Auswahl „Ort“, „Boden“; Knopf „Los“ / „Neu starten“ | Kraftpfeil, Betrag, Richtung, Angriffspunkt, Maßstab (ein Kästchen steht für … N), Gesamtkraft, Gegenkraft | Maßstabsbalken oben links („1 Kästchen = … N“), Raster, Namen der Kräfte; Zahlen an Pfeilen nur, wo die Seite sie zeigt (`zeigen`) |
| `Diagramm` | `darstellen/bewegungsdiagramme`: eine Fahrradfahrt, die Freundin am Start schreibt jede Sekunde Weg und Tempo auf | Regler „Zeit t: **Wert** s“; Knopf „Los“ / „Neu starten“ | Weg-Zeit-Diagramm (s-t), Geschwindigkeit-Zeit-Diagramm (v-t), Steigung, Abschnitt | Achsen „t in s“, „s in m“, „v in m/s“ |
| `Kraftwandler` | `umformen/hebel`: Lisa und Ben wollen wippen, Ben ist schwerer; Rollen und Flaschenzug (`umformen/rollen-flaschenzug`): eine Kiste mit Werkzeug soll auf der Baustelle über eine Rolle an der Decke nach oben | Regler „<Name>: **Wert** kg“, „Platz von <Name>“, „Kraft“, „Last“, „Tragende Seile“, „Seil ziehen: **Wert** m“; Auswahl „Zugrichtung“; Knopf „Seil ziehen“ / „Neu starten“; Aufgaben: „Deine Antwort in N / m“ | Wippe, Hebel, Drehpunkt, Hebelarm (Kraftarm bis zur Hand, Lastarm), zwei auf einer Seite (Produkte zusammenzählen), feste Rolle, lose Rolle, Umlenkrolle, Flaschenzug (oberer und unterer Block), tragende Seile, freies Seilende (trägt nur, wenn es von einer unteren Rolle nach oben läuft), Seilweg, Hubhöhe, Kraft mal Weg | Plätze 1 bis 5, Masse über jedem Kind; Skala „Abstand vom Drehpunkt in m“ (Striche alle 0,1 m, Zahlen bei 0,5 m); Lasten in N, „Kraft ?“; Kiste in N oder kg; Nummern der tragenden Seile, „Zugseil“; Lineale „Handweg“ und „Hubhöhe“; „Ziel“; Schild „Kind: höchstens“ |

Aufgaben mit Zeichnung nennen ihre Zahlen nur im Bild. Für Bildschirmleser steht derselbe Inhalt als unsichtbarer Text
(`<p class="nur-vorlesen">{{ angaben(task) }}</p>`, Muster `MessgeraetAufgabe.vue`); bei statischen Figuren über einer
Frage steht er im `name`. Zahlenfelder lesen mit `lesen` aus `Mechanik.ts` (Komma, „+“, „−“, eine Einheit dahinter).
Eine Aufgabenkomponente sperrt ihre Eingabe nie nach einer falschen Antwort.

## Sources

Karte `map/physik.yaml` (Quellen KMK, HE, BY, NW stehen dort je Baustein). Keine Fremdbilder, keine Zitate. Die Werte
des Ortsfaktors sind gerundet (Erde 9,81, Mond 1,62, Mars 3,71).

## Adding a chapter or round

1. Baustein-ID und „Ich kann"-Satz aus `https://lernapps.net/apps/map/physik.json` nehmen; ein Baustein, den die Karte
   nicht hat, geht als Vorschlag an `lernapps/apps` (`map/physik.yaml`).
2. Ordner `src/<kapitel>/` mit `chapter.yaml` anlegen, in `src/app.yaml` unter `chapters` eintragen.
3. Seite nach dem Muster anlegen (Abschnitte oben), `competencies: [<id>]`; Vorbilder: `src/geschwindigkeit/geschwindigkeit.yaml` (Spur, Komponenten) und `src/fall-wurf/*.yaml` (generated mit Datendatei).
4. Fehlt eine Szene oder Aufgabenart, `Mechanik.ts` oder die Aufgabenkomponente erweitern und ihren Test.
5. Test mit naivem Löser für jeden neuen `generated`-Block, dann `npx --no -- lernapps check`, Laientest, Commit.

## Rules learned from mistakes

- Rechenaufgaben aus Alltagsformeln (v = s : t, km/h) löst ein Laie ohne die Seite. Darum prüfen Aufgaben auf diesen Seiten die Darstellung (Spur, Takt, Einheiten) und Fehlvorstellungen; reine Divisionen sind kein Beleg.
- Ein Boolean-Prop ohne Wert ist in Vue `false`: Schalter, die standardmäßig an sein sollen, heißen negativ (`ohneKnopf`, nicht `knopf`).
- Ein Aufgabentext darf die Zahlen nicht nennen, wenn sie in der Zeichnung stehen; sonst lösen Lernende ohne die Darstellung.
- Ein LLM-Laie liest Zeiger auf die Sekunde und kennt Hebelgesetz und Dreisatz. Eine Aufgabe hält nur, wenn ihr Weg
  einen Gedanken der Seite braucht, den der Alltag falsch macht; Ablesen allein ist nur dort genug, wo es der Baustein
  selbst ist (`messen`).
- Messgeräte haben keine Ziffernanzeige; die Stoppuhr zählt Minuten mit einem Minutenzähler.
