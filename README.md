# Worksheet Maker (CHEM 3A)

Live page: https://itsdrdan.github.io/worksheets/

Pick topics from any of the 14 CHEM 3A chapters and print a worksheet: versions A and B, work space, an answer key with the steps, and an optional reference page. Students can make practice worksheets with hints and answers.

Not a study game: keep it off the Study Hub.

## Rebuild the questions

The questions come from the `questionbank` repo and the picture code from `finalexam`, both cloned beside this folder.

    node tools/build-data.js

It must end with "no problems". It writes `data.js` and `data/3A-1.js` to `data/3A-14.js`. Do not edit those by hand. Topics are listed at the top of the script. Final Boss questions are sorted into topics in `tools/exam-topics.json`.
