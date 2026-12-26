# Loan Calculator

Home loan calculators for Australia: repayments, borrowing power, what I can afford, stamp duty, and side-by-side comparison.

- **Open on Windows:** double-click `index.html`.
- **iPhone and iPad:** needs to be on a web address first. Then open it in Safari, tap Share, then Add to Home Screen.
- **Update rates:** everything set by government (stamp duty, grants, income tax) is in `js/rates.js`, except first home buyer formulas, which are in `firstHomeDuty` in `js/calc.js`. Change `CHECKED` when you re-check them.
- **After any change:** open `tests.html`. It should say all tests passed. When publishing, raise the version number at the top of `sw.js`.

Stamp duty changes most often on 1 July and after state budgets (May and June).
