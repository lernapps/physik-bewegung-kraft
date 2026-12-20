# What the build says about a self-assessment

The build and `lernapps check` (`validate.mjs`) write one line per problem: file, line, place, what to do. For
example:

`src/prozent/chapter.yaml:9: selfAssessment.pages[0].exercises[0]: /prozent/prozentwert/#prozent-raten names no exercise of src/prozent/prozentwert.yaml; …`

The hint on the size of a step names its file and place too. What lies behind the problems:

- A reference names no exercise: the exercise was renamed or moved, or the id is wrong.
- `einschaetzung` is reserved: no chapter or page may have that id.
- A recap page (`recap`) is never part of a self-assessment, whatever exercises it has (at most two): choose an
  exercise of a page of the app's own competencies.
- `selfAssessment` in `src/app.yaml`: never there. The app's self-assessment comes from the chapters.
