#!/bin/bash
cd "$(dirname "$0")"
pages() { mutool info "$1" 2>/dev/null | grep '^Pages:' | grep -o '[0-9]*'; }
echo '\def\reportpages{0}\def\codepages{0}' > totals.tex
for i in 1 2 3; do
  python3 build_submission.py
  tectonic SAFAR_Submission.tex >/dev/null 2>&1
  tectonic SAFAR_Code.tex >/dev/null 2>&1
  r=$(pages SAFAR_Submission.pdf); c=$(pages SAFAR_Code.pdf)
  echo "\\def\\reportpages{${r:-0}}\\def\\codepages{${c:-0}}" > totals.tex
done
tectonic SAFAR_Submission.tex 2>&1 | grep -E "^error|Writing"
tectonic SAFAR_Code.tex 2>&1 | grep -E "^error|Writing"
cat totals.tex
