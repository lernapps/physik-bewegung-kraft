# Rules for the place on the learning map

## One page per competency

```rule
id: one-competency-per-page
scope: tooling
severity: hint
```

1. Put one id into `competencies`. Several pages may share one large competency.

## Prerequisites come before the page that needs them

```rule
id: prerequisites-in-order
scope: tooling
severity: warning
```

1. For each direct prerequisite (`requires` in the map) of a page's competency, do one of these:
   - practise it on the same page or an earlier one;
   - repeat it on a recap page before;
   - link its page on the map in the text: `https://lernapps.net/apps/map/<subject>/c/<id>/`;
   - name it in `ahead: [<id>]` and practise it on a later page.
2. Fix a finding by its kind:
   - order: the app has it, but later. Move the pages.
   - gap: the app lacks it, but practises something it builds on. Practise it in between, recap it or link it.
   - entry: the app has nothing of its chain. Recap it or link it.
   - ahead: no page practises it, or it is not needed. Practise it, or remove it from `ahead`.
3. Fix order and gap before the listing where the map says `explainerFocus: competency`: they are errors there.

## The strand or subject and the page competencies are on the map

```rule
id: competencies-on-map
scope: tooling
severity: warning
```

1. Take `strand` from the subject's map, and the `competencies` of each page from that strand.
2. Use `subject` instead only where the map says `explainerFocus: competency`. One page still stays in one strand.
3. Recap only competencies of a map, of any strand, that no page of the app practises.
4. Fix a finding before the listing: it is an error there.

## Each page teaches its competencies

```rule
id: content-matches-competencies
scope: tooling
severity: hint
```

1. Teach what the "Ich kann …" sentence (`iCan`) of the competency says, nothing else and not clearly more.
2. Propose a competency the map lacks to `lernapps/apps` (`map/<subject>.yaml`); never invent one in the app.

## A recap page names each competency it repeats

```rule
id: recap-names-competencies
scope: tooling
severity: warning
```

1. Name each competency of `recap` in the text, by its `name.de` or its `iCan` sentence from the map; best as a short
   self-check at the start.

## A recap page at the start brings no setting of its own

```rule
id: recap-no-setting
scope: tooling
severity: warning
```

1. Put setting, characters and material of the app into `intro` (shown above the first learning page) or onto that page:
   learners may skip a recap.
2. On a recap page before it, use a figure only to repeat a prerequisite. The check warns about every figure there.
