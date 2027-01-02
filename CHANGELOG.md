# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Accounts with email and password. Sign-in attempts are limited per account and per address, and new accounts per address.
- Applications with role, company, stage, source, listing link, location, work arrangement, salary range, date applied and notes. They can be added, edited and deleted.
- Stage history: every move of an application is recorded with its time.
- A list of applications, the most recently changed first, with a filter by stage.
- A board with a column for each stage. Cards move by dragging with a mouse, by dragging with a finger after a long press, or with the Move button, which works from the keyboard. Moving to Applied fills in today as the date applied if there is none.
- Companies: a list with the number of applications and contacts of each, and a page for each company with its website, location, notes, applications and contacts. Renaming a company changes it on all its applications. A company without applications can be deleted.
- Contacts: recruiters, hiring managers and others, with role, company, email, phone, profile link and notes. They can be linked to any number of applications, also at another company, as with an agency.
- Links to applications, companies and contacts at the top of every page.
- `/api/health`, which reports whether the database and the session secret are set up.

### Fixed

- Forms keep what was typed when the server cannot be reached or fails, and say so. Before, an error page took their place and the text was lost. Deleting an application reports it in the dialog.
- Text with an invisible null character, which copied text sometimes contains, no longer makes saving fail.
- A date with a year such as 0027, which comes from typing only two digits, is no longer accepted.
