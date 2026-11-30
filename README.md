# HES Summary Analysis Tabulations prototype

This repository contains a browser-based demonstration form for applications to the HES Summary Analysis Tabulations service. It turns DARS Application: HES Tabulations v1.7 in docx format into a guided web form. The form collects applicant and request details, lets the applicant choose HES data products, and downloads the completed answers as a JSON file.

This is a front-end prototype. It does not submit applications to NHS England, connect to a server, or validate HES requests. The downloaded JSON is a local representation of the answers for demonstration and further development.

This was written with the assistance of an AI agent, see AGENTS.md for more information.
There are no guarantees of the functionality of this prototype,
its function is aimed purely as a requirements discussion and exploration piece.

## Project structure

| File or folder | Purpose |
| --- | --- |
| `index.html` | Page shell, applicant details, purpose/methods/outputs, data product selection, progress indicator, and success state. |
| `app.js` | Product catalog, generated dataset steps, wizard navigation, conditional commercial-purpose question, validation, structured filters, and JSON download. |
| `styles.css` | Responsive layout, form controls, and OpenSAFELY Jobs-inspired colour palette. |
| `Application Summary Template _HES-Tabulations.docx` | Source application form used to shape the prototype questions and choices. |
| `example-output/` | Example JSON application output. |
| `.gitignore` | Ignores LibreOffice lock files whose names start with `.~lock`. |

The application is intentionally implemented with plain HTML, CSS, and vanilla JavaScript. There is no build step, package manager, framework, or runtime dependency.

## Run the prototype

Open `index.html` in a modern browser. To serve it locally instead, run a static file server from the project root, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The form works entirely in the browser; submission creates a JSON `Blob` and starts a local file download.

## Form behavior

- The first wizard step contains applicant details, purpose, methods and outputs, plus the requested data products.
- Selecting one or more products adds a wizard step for each selected product. Deselecting a product removes its step; still-selected product steps keep their current answers while the selection changes.
- Each product step contains data years, fields, measures and structured filters. Explanatory notes use native folded `<details>` elements.
- Filter field options are built from checked fields in that product’s Fields section. Selecting a field therefore makes it available to filter on. Removing a field selection also removes it from filter dropdown options.
- APC has a choice to remove the standard HES tabulation rules; it is optional and only appears on the APC step.
- Applicant fields marked required must be completed, at least one data product must be selected, and every selected product requires at least one year, field and measure before the JSON can be downloaded. Commercial-purpose details become required only when “Yes” is selected.
- The form follows the prototype requirements: no “Other” data product or grouping option, no data-periods summary on the first step, no example spreadsheet upload, and no “Defining the table” section.

## Extending the form

### Add or edit a data product

1. Add or update its checkbox in the `Data required` fieldset in `index.html`. The checkbox `value` must match the product key used in `app.js`.
2. Add or update that key in the `catalog` object near the top of `app.js`. A product entry has a display `title`, short label, earliest available year, guidance text, a `groups` object of field-group labels to arrays of field choices, and a `measures` array.
3. The `makeStep()` function renders those catalog values. It also renders years, explanatory notes and the shared filters UI. Keep input names ending in the product key conventions (`<key>Years`, `<key>Fields`, and `<key>Measures`) so collection and validation continue to work.

### Change validation or collected output

- `validateStep()` controls the fields required to move through the wizard and download the JSON. Update it when required answers change.
- `valuesIn()` reads named form controls into arrays for checkboxes and scalar values for text/select/radio controls.
- The submit handler assembles an object with `formName`, `prototype`, `submittedAt`, `applicant`, and a `datasets` object keyed by product. Each product includes its selected years, fields, measures, applicable APC rule preference, and `filters` array. Each filter has a `field`, `condition`, and `value`.
- If the input names or exported shape change, review the example in `example-output/` and update it if it is intended to remain representative.

### Change the visual design

The main colour tokens are defined in `:root` at the top of `styles.css`. They provide the dark navy text, bright blue accent, pale page background and neutral borders used to align with OpenSAFELY Jobs. The stylesheet also contains the responsive layout and component rules.

## Source and scope

The form is based on the supplied Word document and the requirements in `AGENTS.md`. It is a demonstration rather than an authoritative copy of the current NHS England application process. Before using it operationally, confirm the questions, available fields, measures, years, disclosure rules and output format with the service owner.
