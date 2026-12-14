---
title: "Course Metadata"
---

# Course Metadata

Every course `_index.md` under `apps/ayokoding-web/content/en/learn/courses/<slug>/` declares
catalog metadata. The catalog page, the sidebar category groups, and the course header render
from these fields.

## Required fields

- `category`: one of the 14 ids below.
- `description`: one sentence, 20–120 characters, one line, no `·`, ending in `.`, `!`, or `?`.
- Non-outline courses also declare `format` (one of the six below) and `estimatedHours`
  (integer, 1–200). Outline courses (`status: outline`) may omit `format` and `estimatedHours`.

## The 14 category ids

`tools-and-practices`, `programming-languages`, `computer-science`,
`application-development`, `data-and-databases`, `systems-and-networking`,
`architecture-and-distributed-systems`, `infrastructure-and-operations`, `security`,
`ai-engineering`, `product-and-leadership`, `interview-preparation`, `accounting`,
`erp-systems`. Display order follows this list. A course with a missing or unknown category
renders under "Other courses"; no check keeps that group empty (see Drift guard below).

## The six formats

`by-example`, `primer`, `annotated-concept`, `annotated-concept-no-code`, `in-the-field`,
`capstone`. The tutorial gates read a course's mode from `format` (`annotated-concept-no-code`
selects the no-code sub-mode; `annotated-concept` selects standard mode).

## Estimated hours

`estimatedHours` is a stored whole number of hours for the course's current files, computed by hand: prose minutes
(words / 200) plus code minutes (lines / 10); code shown both inline and in files counts once
(the larger of the two); whole hours, minimum 1. No tool computes or checks it. After adding or removing material,
recompute and store the new value.

## Drift guard

No check in `apps/ayokoding-web` validates every course's metadata. The retired app's guard (scenario "Every course in the library carries valid metadata") has no equivalent: it did not move to the Go app, and rebuilding it is not planned in this work. Every rule on this page is therefore unenforced by decision. Runtime parsing is tolerant: a bad value does not stop a page from rendering, and nothing rejects it.
