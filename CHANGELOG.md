# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Accounts with email and password. Sign-in attempts are limited per account and per address, and new accounts per address.
- Applications with role, company, stage, source, listing link, location, work arrangement, salary range, date applied and notes. They can be added, edited and deleted.
- Stage history: every move of an application is recorded with its time.
- A list of applications, the most recently changed first, with a filter by stage.
- A board with a column for each stage. Cards move by dragging with a mouse, by dragging with a finger after a long press, or with the Move button, which works from the keyboard. Moving to Applied fills in today as the date applied if there is none.
- `/api/health`, which reports whether the database and the session secret are set up.
