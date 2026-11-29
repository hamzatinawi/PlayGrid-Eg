---
name: Feature Task (Team Backlog)
about: Create an engineering task assigned to Role 1, Role 2, Role 3, or Role 4
title: "[FEAT][Role X] Short descriptive title"
labels: enhancement
assignees: ''
---

## Role Owner
- [ ] Role 1 — Integration, Security & Hardware
- [ ] Role 2 — Storefront & Discovery
- [ ] Role 3 — Checkout & Orders
- [ ] Role 4 — Admin BI & Analytics

## Objective & Scope
<!-- Clear description of the feature and user/business value -->

## Target Files (Zero-Conflict Isolation)
- Backend: `backend/app/routers/...`, `backend/app/services/...`
- Frontend: `frontend/src/modules/...`

## Acceptance Criteria
- [ ] API matches `docs/API_CONTRACT.md`
- [ ] UI follows PlayGrid dark esports theme (`#090d16` / `#111827` / cyan-violet accents)
- [ ] Automated pytest tests added for core happy path + edge/auth failures
- [ ] `npm run build` & `pytest -v` pass cleanly before opening PR to `dev`
