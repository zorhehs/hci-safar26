# Notes for printing the report (not part of the report)

- Each hand task (H1 to H6, W1 to W5, and the five paper sketches) is a page in `report/SAFAR_Submission.pdf` with a small red note "Write this yourself by hand" next to its heading. The page shows exactly what to draw or write. Copy it onto paper by hand (blue or black pen, diagrams may be pencil), sign the bottom, then remove that printed page and put your handwritten page in its place.
- The persona, the Norman scores and the test case details are drafts. Change them to your own view.
- Appendix B: if you used these notes for the hand tasks, say so in the AI table.
- Write your program and section on the title page. Number the code pages so they continue after the last page of the report.
- The manual says to write names and CMS IDs at the top of every page. The report now has them only on the title page and in Appendix B, as you asked. To put them back, add `\fancyhead[C]{\small Shehroz Riaz (CMS 502741) and Aliyan Zulfiqar (CMS 479753)}` after `\pagestyle{fancy}\fancyhf{}` in `report/SAFAR_Submission.tpl.tex`, and the same in `build_submission.py` for the code listing, then rebuild.
