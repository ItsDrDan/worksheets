# Worksheet Maker (CHEM 3A and CHEM 1A)

Live page: https://itsdrdan.github.io/worksheets/ (CHEM 1A opens with `?course=1A`)

Pick a course, then topics from any of its chapters, and print a worksheet: versions A and B, work space, an answer key with the steps, and an optional reference page. Students can make practice worksheets with hints and answers. CHEM 3A has 14 chapters. CHEM 1A has OpenStax Chemistry 2e Chapters 1 to 11, in the order the class covers them (1, 2, 3, 4, 9, 5, 6, 7, 8, 10, 11).

Not a study game: keep it off the Study Hub.

## Rebuild the questions

The questions come from the `questionbank` repo and the picture code from `finalexam`, both cloned beside this folder.

    node tools/build-data.js

It must end with "no problems". It writes `data.js`, `data/3A-1.js` to `data/3A-14.js` and `data/1A-1.js` to `data/1A-11.js`. Do not edit those by hand.

- CHEM 3A topics are listed at the top of the script. CHEM 1A topics are in `tools/topics-1a.js`.
- Final Boss questions are sorted into topics in `tools/exam-topics.json` (3A) and `tools/exam-topics-1a.json` (1A).
- Some quantum questions point to a picture or table that the question bank does not hold. `node tools/quantum-figs.js` reads those from the `quantumchemistry` game into `tools/quantum-figs-1a.json`. Run it again if those questions change.
- Links made before CHEM 1A was added have no course in them. They open CHEM 3A.
