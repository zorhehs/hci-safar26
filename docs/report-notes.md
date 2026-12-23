# Notes for printing the report (not part of the report)

- Red sheets (H1 to H6, W1 to W5) show exactly what to draw or write. Copy each onto paper by hand (blue or black pen, diagrams may be pencil), sign the bottom of each page, and put your handwritten page where the red sheet is. Do not print the red sheets.
- Brown boxes mark what only real work can give: the five paper sketches, test results, SUS scores, problems and changes, the work log, the checkpoints and the actual results in the test log. Do not invent these. Remove each brown box when you have filled it.
- H5 uses the pause screen printed in the report. If you make your own pause screen, redo the sums with your own three passengers.
- The persona, the Norman scores and the test case details are drafts. Change them to your own view.
- Appendix B: if you used these notes for the hand tasks, say so in the AI table.
- Write your program and section on the title page. Number the code pages so they continue after the last page of the report.
- The manual says to write names and CMS IDs at the top of every page. The report now has them only on the title page and in Appendix B, as you asked. To put them back, add `\fancyhead[C]{\small Shehroz Riaz (CMS 502741) and Aliyan Zulfiqar (CMS 479753)}` after `\pagestyle{fancy}\fancyhf{}` in `report/SAFAR_Submission.tpl.tex`, and the same in `build_submission.py` for the code listing, then rebuild.
