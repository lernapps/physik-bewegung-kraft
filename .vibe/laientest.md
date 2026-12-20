# Laientest und Fachcheck

Prüfer: frische Sub-Agenten ohne Kenntnis der App. Der Laie kennt Strecke und Zeit messen und den Alltag, sonst nichts.
Stand: Musterseite `geschwindigkeit/geschwindigkeit`. Die übrigen Seiten folgen, jede mit eigenem Durchgang (5 Seeds je Generator).

## Runde 1 (Musterseite, erste Fassung)

Fund: Alle drei Generatoren und beide Fragen waren ohne die Seite lösbar. Grund: Alle Zahlen standen im Aufgabentext, und
„Strecke durch Zeit“ kennt man aus km/h. Die Aufgabe „gleich schnell, immer gleiche Abstände“ war nur Raten.
Fachcheck: „gleichmäßig“ statt „gleichförmig“; Formel v = s : t fehlte; „Takt“ nicht vor dem Regler erklärt; alle 36 Paare
von „Wer ist schneller?“ hatten den Sieger mit der kleineren Strecke („kleinere Strecke gewinnt“ löste alles); „gleich schnell“
kam nie vor; Rückmeldung nannte die Lösungswerte; Zeitmarken liefen bei 360 px zusammen.

Behoben: „gleichförmig“, Formel und Bedingung im Text; Takt und Tempo vor dem Regler erklärt; gleich-schnell-Paare in
`src/data/spuren.yaml`; Rückmeldung ohne Lösungswerte; Zeitmarken nur mit Abstand von 30 px; Abstände der Spur-Aufgabe sind
ganze Meter und stehen nicht im Text; Aufgabe „Fehler finden“ und Vorhersage „Takt ändern“ statt Wahr-Falsch.

## Runde 2 (Musterseite, überarbeitet)

Fund (offen): Weiterhin ohne die Seite lösbar, weil „Strecke durch Zeit“ Alltagswissen ist (km/h) und die Zahlen im Text
stehen. Die Seite lehrt hier vor allem die Darstellung (Bewegungsspur, Takt) und die Fehlvorstellung „größerer Abstand = schneller“.
Danach: Optionen stehen nicht mehr alle an erster Stelle; „Maßstab“ durch „Meterskala“ ersetzt.
Offen für die Entscheidung des Owners: siehe Checkpoint-Frage.

## Runde 3 (ganze App, 21 Seiten): vier Laien-Prüfer und vier Fachprüfer

Prüfer: frische Sub-Agenten, die die App nicht geschrieben haben. Laien kennen den Alltag und die Voraussetzungen der Karte,
lesen nur, was Lernende sehen, lösen zuerst nur den Reiter „Übung“ (je Generator die Aufgaben 1 bis 5), danach die Seite.
Rohberichte: `/tmp/physik-bk/laientest-A.md` bis `-D.md`, `fachcheck-A.md` bis `-D.md`.

Funde (Stand vor der Überarbeitung), nach Art:

1. **Fachliche Fehler und Vorgriffe** (Fachcheck): Eis-Bühne bremste, obwohl der Text „glatt“ sagte; Tisch von 7 bis 20 m;
   Tauziehen zeigt a = F : m vor der Beschleunigung; „Reibung zeigt immer gegen die Bewegung“; Masse als „Stoff“; die
   Kompetenz „Zeit berechnen“ wurde nicht geübt; Läufer-Aufgabe hatte immer dieselbe Lösung.
2. **Anzeige:** Schrift in den Zeichnungen 10,1 px bei 360 px (jetzt 12 px im viewBox, etwa 11,2 px); Lösung erschien in der
   Zeichnung nach falscher Antwort (jetzt nur nach richtiger); Stoppuhr sprang nach „Prüfen“ zurück (entfernt); doppelte
   Punkte bei der Landung (behoben); Knopf „Los“ fehlte, weil `knopf` standardmäßig falsch war (jetzt `ohneKnopf`).
3. **Aufgaben, die ein Laie ohne die Seite löst:** Fast alle Ablese- und Rechenaufgaben. Beispiele: Maßband ablesen, kg in g,
   Strecke durch Zeit, Kraft durch Maßstab, Tauziehen, Last durch Seile. Gründe: „Strecke durch Zeit“ kennt man aus km/h; das
   Ablesen einer Skala lehrt die Zeichnung selbst; die Fehlvorstellungen sind nur zum Teil Alltagsirrtümer. Nur an Fehl-
   vorstellungen scheiterten die Laien: „Lkw drückt stärker“, „Fläche größer, mehr Reibung“, „Kurve mit gleichem Tempo ist
   keine Änderung“, „ohne Kraft bleibt es stehen“, Masse auf dem Mond.
4. **Aufgaben, die sich gegenseitig verraten** (Reihenfolge innerhalb einer Seite) und Rückmeldungen, die die Lösung nennen.

Die Überarbeitung (Runde 4) ersetzt schwache Aufgaben durch Fehler finden, Vorhersage mit Begründung und Aufgaben, die die
Darstellung der Seite brauchen, und schreibt Rückmeldungen um. Der Stand danach steht unten.

## Runde 4 (ganze App nach der Überarbeitung): vier frische Laien-Prüfer

Dieselbe Methode (nur Reiter „Übung“, je Generator die Aufgaben 1 bis 5, danach die Seite bei 1280 und 360 px). Rohberichte:
`/tmp/physik-bk/laientest-A.md` bis `-D.md` (Runde 4), `laientest-runde1-A.md` bis `-D.md` (Runde 3).

**Im ersten Versuch falsch, weil nur die Seite die Antwort liefert (Soll-Zustand):** `tacho-kurve`, `aenderungen-finden`
(Geschwindigkeit hat auch eine Richtung), `wippe-vorhersage` (Produkt statt „gleich weit“), `umhaengen` und `vier-rollen`
(Seile, nicht Rollen, zählen), `kraft-aus-spur` Nr. 2 und 5 („ohne Änderung keine Kraft“), `kurve-gleiches-tempo`
(Fliehkraft), `bremsen-beschleunigung` (Vorzeichen), `vierfache-hoehe` (Wurzel), `fallstrecke-berechnen` Nr. 1 (g · t statt
½ · g · t²). Die Aufgaben `fallzeit-bestimmen`, `fallstrecke-berechnen` und `aufprall-tempo` waren ohne die Formeln der Seite
nicht lösbar.

**Offene Funde (Aufgabe ohne die Seite lösbar), mit Begründung, warum sie bleiben:**

| Aufgaben | Grund |
|---|---|
| `massband-lesen`, `stoppuhr-lesen`, `waage-lesen`, `waage-strich`, `strich-wert`, `kraftmesser-ablesen`, `weg-ablesen`, `tempo-ablesen`, `spur-strecke`, `spur-zeit`, `tempo-lesen` | Der Baustein ist das Ablesen selbst („Ich kann Strecken und Zeiten messen“, „darstellen und ablesen“). Die Zeichnung erklärt sich beim Hinsehen. Die Seite liefert die Einheit und das Verfahren, nicht ein Wissen, das man nicht erraten kann. |
| `spuren-vergleichen`, `laeufer-vergleichen`, `v-aus-km-und-min`, `weg-aus-v-und-t`, `zeit-im-tunnel`, `beschleunigung-berechnen`, `-kmh`, `-lesen` | „Strecke durch Zeit“ kennt man aus km/h. Die Seiten prüfen Rollen der Größen und Umrechnen. Ein Laie mit Dreisatz löst sie mit etwas Aufwand. |
| `wippe-platz`, `hebel-kraft`, `brecheisen-kraft`, `hebel-weg`, `seilweg-lesen`, `seilweg-berechnen`, `zugkraft-aus-seilen`, `seile-noetig` | Die Wippen- und Flaschenzug-Regeln lassen sich aus „Verhältnis umkehren“ ableiten. Die Seiten prüfen die Anwendung. |
| `gesamtkraft-ablesen`, `fehlende-kraft`, `vierte-kraft` | Tauziehen-Alltag; Einstiegsaufgaben. |
| `gesamtkraft-im-winkel` | Braucht Pythagoras aus der Mathematik; dass die Diagonale die Gesamtkraft ist, sagt nur die Seite. |
| `stoppuhr-lesen` | Die Digitalanzeige nennt die Zeit schon. Offen: Digitalanzeige in einem Teil der Aufgaben weglassen. |

Die Rückmeldungen nach falscher Antwort nennen in dieser Runde den Fehler und den Weg, nicht die Lösung (Ausnahmen:
`flaeche-breit`, `lena-waagerecht`: der Satz sagt fast die Lösung). Schrift in den Zeichnungen: 11,1 px und mehr bei 360 px,
nur in den kleinen Auswahl-Diagrammen vorher 9,9 px (jetzt 14 px). Offen: Beschriftungen überlappen bei einzelnen Seeds im
Kraefteplan und Kraftwandler bei 360 px; die Auswahl des KI-Tutors ragt 7 px über den Rand (Laufzeit des Explainers).

**Fazit:** Kein Fund aus dem Bereich „Fehlvorstellung“ ist offen; offen bleiben die Aufgaben, die Ablesen und Rechnen
selbst prüfen. Der Owner entscheidet, ob er sie akzeptiert oder die Seiten dafür umbauen lässt.

## Runde 5: Nachbesserung nach dem Laientest (Auftrag des Owners: Funde zuerst beheben)

Behoben:

- **Aufgaben, die ihre Antwort selbst nannten:** `knete-wurst` (der Text sagte „Nichts geht verloren“), `umrechnen-fehler` (3,6 stand
  in der Frage), `lkw-fahrrad`, `schnittpunkt`, `zug-kuerzer`, `klotz-gleitet`, `jonas-tisch`, `messung-unmoeglich`,
  `vier-seile-vergleich`, `moegliche-gesamtkraft`: Optionen gleich lang und gleich gebaut, jede falsche Option eine echte
  Fehlvorstellung, die richtige an wechselnden Plätzen. Ein Skript prüfte alle Fragen: Die richtige Option ist nirgends mehr die
  deutlich längste (Rest: Unterschiede von bis zu 4 Zeichen).
- **Rückmeldungen mit Lösung:** `flaeche-breit`, `lena-waagerecht`, Rückmeldungen der Mehrfachwahlen: jetzt Hinweis auf den Denkweg.
- **Aufgaben ohne Zahl, die man nicht lösen konnte:** `gewichtskraft-ort`, `masse-aus-kraft` nennen g im Text; `fallzeit-bestimmen`
  nennt g in der Frage; `mistakes` ergänzt.
- **`stoppuhr-lesen`:** Jede Aufgabe außer jeder dritten hat keine Digitalanzeige mehr; Lernende lesen den Sekundenzeiger und
  einen Minutenzähler (springt je Minute) ab. Die Aufgaben mit Digitalanzeige bleiben als Einstieg.
- **Text und Anzeige:** Zeitmarken beim Wurf stehen neben den Punkten (vorher fehlten 1 s, 1,5 s, 2 s); Schrift der kleinen
  Diagramme 14 px; falsche Verweise („drücke Los“, „im Bild“) und unerklärte Wörter (Schwere, Trägheit, Reibung, Start, Tragende
  Seile) behoben.

Weiter offen und dem Owner zur Entscheidung vorgelegt: Ablese- und Rechenaufgaben, die den Baustein selbst prüfen (siehe Tabelle
oben). Überlappungen einzelner Beschriftungen bei 360 px im Kräfteplan und im Kraftwandler (`seile-noetig`, `seilweg-lesen`).
