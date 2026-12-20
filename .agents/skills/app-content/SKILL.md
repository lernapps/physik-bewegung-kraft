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

1. `messen`: strecke-und-zeit-messen (`strecke-zeit`), masse
2. `geschwindigkeit`: geschwindigkeit, geschwindigkeit-berechnen
3. `darstellen`: geschwindigkeitsaenderung, bewegungsdiagramme
4. `kraefte`: kraft-wirkungen, kraft-darstellen, wechselwirkungsprinzip, reibung
5. `umformen`: hebel, rollen-flaschenzug, goldene-regel
6. `bewegung-kraft`: kraefte-zusammensetzen, kraft-aendert-geschwindigkeit, traegheitsprinzip
7. `masse-gewicht`: gewichtskraft, gewichtskraft-berechnen
8. `fall-wurf`: beschleunigung, freier-fall, waagerechter-wurf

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
- Zu jedem `generated`-Block und jeder Aufgabenkomponente gehört ein Test mit einem naiven Löser nach Alltagsregeln
  (`test/naiv.test.ts`, `src/components/*.test.ts`), der auf den meisten Seeds falsch liegt.
- Laientest: frischer Prüfer, kennt nur die Karten-Voraussetzungen, Bericht `.vibe/laientest.md`.

| Muster | Form | Fest | Variabel |
|---|---|---|---|
| Rechnen mit Einheit | `generated` | Aufbau, Formel, Einheit | Werte aus nahen Bereichen, `mistakes` je Fehlvorstellung |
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
  mit demselben Code. Anzeigekomponenten: `Bewegungsbuehne`, `Kraefteplan`, `Diagramm`, `Messgeraet`,
  `Kraftwandler`. Aufgabenkomponenten (senden `answer`): `BuehneAufgabe`, `KraefteAufgabe`, `DiagrammAufgabe`,
  `MessgeraetAufgabe`, `KraftwandlerAufgabe`; jede hat `generate`, `check`, `solution`, `wrong`, `reason`, `describe`,
  `about` und die vier Tutor-Funktionen.
- Bei `prefers-reduced-motion` steht der Endzustand sofort da. Jede Komponente bleibt unter 20 kB gzip.

## Sources

Karte `map/physik.yaml` (Quellen KMK, HE, BY, NW stehen dort je Baustein). Keine Fremdbilder, keine Zitate. Die Werte
des Ortsfaktors sind gerundet (Erde 9,81, Mond 1,62, Mars 3,71).

## Adding a chapter or round

1. Baustein-ID und „Ich kann"-Satz aus `https://lernapps.net/apps/map/physik.json` nehmen; ein Baustein, den die Karte
   nicht hat, geht als Vorschlag an `lernapps/apps` (`map/physik.yaml`).
2. Ordner `src/<kapitel>/` mit `chapter.yaml` anlegen, in `src/app.yaml` unter `chapters` eintragen.
3. Seite nach dem Muster anlegen (Abschnitte oben), `competencies: [<id>]`.
4. Fehlt eine Szene oder Aufgabenart, `Mechanik.ts` oder die Aufgabenkomponente erweitern und ihren Test.
5. Test mit naivem Löser für jeden neuen `generated`-Block, dann `npx --no -- lernapps check`, Laientest, Commit.

## Rules learned from mistakes

None yet.
