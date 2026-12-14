# Coach-scenarier mot live-modellen (Story 4.5)

Kjørt 2026-12-09 med modell `claude-haiku-5-5`, profilenes første uke fra mandag 2026-11-23.
Opptak i demo-modus: 5. «Som opptaket» betyr samme endringsliste som i `data/coach-demo/`.

| Profil | Melding | Live-endringer | Resultat i motoren | Som opptaket |
| --- | --- | --- | --- | --- |
| D | Jeg er borte torsdag til søndag | `[{"type":"exclude_days","days":["thursday","friday","saturday","sunday"]}]` | 3 økter, endrede dager: 2026-11-24, 2026-11-27, 2026-11-29 | ja |
| D | Jeg har bare tid til to økter denne uka | `[{"type":"drop_session","day":"wednesday"},{"type":"drop_session","day":"friday"}]` | 2 økter, endrede dager: 2026-11-25, 2026-11-27 | nei |
| D | Jeg er helt tom for energi i dag | `[{"type":"reduce_session","reason":"energy"}]` | 4 økter, endrede dager: 2026-11-23 | ja |
| B | Treningssenteret er stengt, jeg må trene hjemme uten utstyr | `[{"type":"swap_to_bodyweight"}]` | 5 økter, endrede dager: 2026-11-23, 2026-11-24, 2026-11-26, 2026-11-27, 2026-11-28 | ja |
| A | Må bli ferdig på 40 min i dag | `[{"type":"reduce_session","reason":"time"}]` | 2 økter, endrede dager: 2026-11-24 | ja |
