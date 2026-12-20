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
