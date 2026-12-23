# Notes for printing the report (not part of the report)

- `report/SAFAR_Handwriting_Guide.pdf` shows exactly what to draw or write for H1 to H6 and W1 to W5. It is not part of the report. Copy each sheet onto paper by hand (blue or black pen, diagrams may be pencil) and sign the bottom of each page.
- `report/SAFAR_Submission.pdf` has a blank page, with a small grey label, where each handwritten page goes (and for the five paper sketches). Print the report, take out the labelled blank page and paste your handwritten page in its place.
- Brown boxes mark what only real work can give: the five paper sketches, test results, SUS scores, problems and changes, the work log, the checkpoints and the actual results in the test log. Do not invent these. Remove each brown box when you have filled it.
- H5 uses the pause screen printed in the report. If you make your own pause screen, redo the sums with your own three passengers.
- The persona, the Norman scores and the test case details are drafts. Change them to your own view.
- Appendix B: if you used these notes for the hand tasks, say so in the AI table.
- Write your program and section on the title page. Number the code pages so they continue after the last page of the report.
- The manual says to write names and CMS IDs at the top of every page. The report now has them only on the title page and in Appendix B, as you asked. To put them back, add `\fancyhead[C]{\small Shehroz Riaz (CMS 502741) and Aliyan Zulfiqar (CMS 479753)}` after `\pagestyle{fancy}\fancyhf{}` in `report/SAFAR_Submission.tpl.tex`, and the same in `build_submission.py` for the code listing, then rebuild.
