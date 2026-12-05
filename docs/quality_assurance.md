# Quality assurance record

Verification date: December 5, 2026

## Executed successfully

- `./scripts/build.sh`
  - R data reconstruction completed: 53,917 raw records and 51,741 primary records.
  - 25 validation checks passed.
  - R static figures generated in `assets/figures/`.
  - `_site/` generated with relative assets and aggregated data.
- `node --check assets/js/story.js` passed.
- Local browser load through `http://127.0.0.1:8765/` succeeded after rebuilding the site.
- Browser resource checks loaded the three local scripts, seven aggregated data files, and the county TopoJSON asset.
- Browser console error check returned an empty error list on the final rebuilt site.
- County map rendered 100 North Carolina paths and matched 100/100 county FIPS joins. The initial FIPS formatting bug was fixed and retested.
- Map control, county selector, year selector, and alcohol count/share toggle were exercised. Returned values matched the generated summaries.
- Scroll-driven state changes were observed: map and alcohol sequences advanced to later steps while scrolling.
- Responsive checks at 1440, 1280, 768, and 390 CSS pixels found no horizontal overflow after the mobile SVG fix. The hero loaded as 51,741 and the map rendered 100 county paths at each tested width.
- Mobile and desktop screenshots were visually inspected. The mobile map SVG was adjusted to fit its container without a horizontal scrollbar.
- Accessibility basics checked: all images had alternative text, headings were present, two labeled selects were present, four labeled buttons were present, five live regions were present, a skip link existed, and the reduced-motion media rule was present.

## Not executed or still pending

- No Quarto or Closeread build was executed because neither was installed in the environment. The project therefore uses the documented custom static fallback.
- GitHub Pages deployment-path testing was not executed because the project has not been published.
- A full keyboard-only walkthrough and screen-reader review were not independently completed; the controls have labels and non-hover selector alternatives but should be reviewed manually before submission.
- No contest form was submitted and no confirmation was obtained.
- The Fall 2026 CAUSE deadline, submission format, hosting requirement, Master's/PhD form procedure, and AI policy remain unverified on the official page reviewed.

