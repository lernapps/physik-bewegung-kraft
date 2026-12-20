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
