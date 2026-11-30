# AGENTS.md

## Project overview
We are building a demonstration prototype of a web form for applications for HES summary analysis tabulations.
It will be an HTML/CSS/Vanilla JS single page application that minimises external dependencies.
It will prompt the user to download a JSON representation of the form data upon submission.
It is largely based on a pre-existing Word document version of the application form.


## The Word document application form
The file is named `Application Summary Template _HES-Tabulations.docx` and is in the project root.
This file was provided by NHS England for us to better understand the applications process for the HES Tabulations service.
This word document contains a multi-page application form for this service.

There are a mixture of free-text and tick-box inputs.
Some of the tick-box options include an "other" option with space for free-text input.

There are large sections of explanatory text in this document.

The first page captures overall information for the request, including which of the three datasets are required.
Following the first page there are individual form sections for each dataset ("data product").

Each dataset form section has a Fields, Measures, Filters, and Defining the Table section.
The filters section has a free text area for the applicant to describe how to filter the data for their request.

## Requirements for the web form

1. The visual style shall be largely similar to that of https://jobs.opensafely.org
2. The form is quite large and complex, with some conditional sections. For this reason it should be implemented as a wizard or as tabbed sections.
3. Any "other" form option should be excluded from our prototype.
4. The Word form also requests that an Excel file with an example of the desired tabulation output to be included, do not include this functionality in the web form.
5. The large sections of explanatory notes should be included on each relevant part of the form but folded as to reduce visual clutter.
6. The first two sections on the first page must be included completely
7. The third section on the first page should omit the "other" option as described above.
8. The third section on the first page should omit the "data periods" section as this information is gathered in later sections.
9. Only render the per-dataset form sections if the user has selected that dataset in the first part of the form.
10. The "Defining the table" section should be omitted from each per-dataset form.
11. The "Filters" section should not be a free-text box but a structured set of fields based on the examples given in the word doc
12. If a user has included a "Field" in their request this field should be available in the "Filters" section

## ehrQL dataset definition downloads

1. Alongside the application JSON download, provide a download of a `dataset_definition.py` generated from the user's selected data products and form answers.
2. Import `create_dataset` from `ehrql`. Import selected data tables from `ehrql.tables.national_sde`, using the name `artificial_hes_{table_id}_{start_year}{end_year}` with two-digit year components. For example, the most recent APC year ending in 2025 uses `artificial_hes_apc_2425`. Provisional and finalised selections for the same period use the same table.
3. Create an empty dataset with `create_dataset()`. For each selected data product, bind its imported table to a variable and apply selected filters with chained `.where()` calls. Respect the APC standard-rules option, and for each selected APC measure named `Count of ... episodes (FIELDs)`, also filter on the lower-case field name without its final `s` being equal to `1` (for example, `fce == 1`).
4. Define the population using `.exists_for_patient()` on each filtered data product table variable, combining multiple product predicates with `|`. Add an event table for each selected product with `dataset.add_event_table`, referencing that filtered table variable and including the selected fields.
5. When a parent field and one or more child groupings are selected, include only the selected child grouping field(s) in the event table, not the raw parent field. When a selected grouping definition uses a `case(...)` expression, import `case` and `when` from `ehrql` and qualify its source fields with the data product table variable.
6. Use lowercase names for all ehrQL field references and event table field names, including fields referenced by filters and grouping expressions.
7. Do not test generated definitions by running them through ehrQL: these table names are unpublished and are not present in released ehrQL builds.
