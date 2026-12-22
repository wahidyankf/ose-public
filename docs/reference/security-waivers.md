---
title: "Security Waivers"
description: "Register of dated security waivers that the repository's gates honour"
category: reference
tags: [security, dependencies, waivers, gates]
created: 2026-12-23
---

# Security Waivers

The Path C rule of the [dependency bump policy](../../repo-governance/development/workflow/dependency-bump-policy/three-path-decision-tree.md)
records every security waiver here. A waiver names the finding, why it cannot be fixed now, its expiry date, and the
engineer or agent that signed it off. A gate honours a waiver only from its waiver file and only until its expiry date.

## Register

| Gate                                    | Waiver file                                                                              | Active waivers |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | -------------- |
| `organiclever-image-amd64` (Trivy scan) | [organiclever-image.trivyignore.yaml](../../scripts/organiclever-image.trivyignore.yaml) | none           |

## Threshold

The OrganicLever image scan reports every severity, from UNKNOWN to CRITICAL. It also reports findings that have no
upstream fix. A finding passes only when a waiver in the file lists it, with an expiry date that has not passed.
