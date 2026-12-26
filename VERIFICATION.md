# REV-SPRINT-06 — Recovery revenue simulator
Date: 2026-12-24. Goal lineage: Milestone 1 first paying client.

## Outcome
Created `index.html` in this directory. Standalone mobile-first offline HTML with Hotel Direct-Booking Recovery and HVAC / Local Dead-Lead Reactivation tabs. Older demos preserved. Cost impact $0; no deployment, external sends, integrations, board/config changes or delegation.

All assumptions and results are illustrative, for one agreed evaluation period. Hotel gross = recovered paid bookings × average booking value. Local gross = eligible leads × recovery rate / 100 × average paid job value. Gross is eligible attributable collected revenue after exclusions. The 10% fee is rounded half-up once to integer cents; retained cents = gross cents minus fee cents, not an independently rounded 90%. Setup, total fees and after-cost amounts use integer-cent arithmetic. Currency displays to cents. Revenue is explicitly not profit. No forecast or actual recovery claim.

Hotel OTA commission is editable 15–25%, explicitly illustrative rather than universal. Counterfactual commission = gross × selected rate, shown separately and never added to revenue or remainder. Actual channel savings are not asserted. Setup defaults to zero; total modeled fees always include selected setup. Zero recovered revenue gives zero percentage fee but any selected setup still applies. No free-service guarantee.

## Exact reproduction commands
From `/Users/manvendrakumar/.openclaw/workspace/mopshy/agents/jordan-workspace`:
```sh
python3 /Users/manvendrakumar/.openclaw/workspace/mopshy/tools/verify_deliverable.py deliverables/revshare-simulator/index.html > deliverables/revshare-simulator/verifier.json
node deliverables/revshare-simulator/test.mjs > deliverables/revshare-simulator/test-results.txt 2>&1
```
Prerequisites: Node supporting built-in fetch and Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (or set CHROME). No dependency installation. Runner uses an ephemeral loopback HTTP port and temporary Chrome profile, and closes/removes them afterward. Open `index.html` directly to use offline.

## Actual results
- Existing verifier PASS; see `verifier.json`. This checks existence/nonempty content and placeholder patterns, not semantic correctness.
- Test runner exit 0: **46 checks passed**, Chrome/159.0.8154.113; full results `test-results.txt`.
- Defaults: hotel $5,000 gross / $500 fee / $4,500 remainder, separate $1,000 OTA comparison. Local $1,750 gross / $175 fee / $1,575 remainder.
- Tested zero bookings/value/leads/recovery rate/job value: zero percentage fee; with $250 setup, total fees $250 and remaining after setup −$250.
- Tested maximum hotel gross $1,000,000 and local $10,000,000; 10/90 splits and $5,000 setup arithmetic. Commission endpoints 15% and 25% leave gross unchanged. All seven sliders clamp to declared min/max values.
- Loopback HTTP 200 and served HTML matches artifact byte-for-byte as decoded text.
- Viewports 360, 740, 1440px wide × 800 high: initial results, zero setup default, keyboard tab switching, hidden inactive panel/comparison, keyboard lead-slider updates, click switching, retained nonzero setup, and no horizontal document overflow in either scenario.
- Home/End keyboard tab selection; active hotel panel plus common setup expose four named sliders in Chrome accessibility tree.
- File URL works with page network disabled; no page JS exceptions or external page requests observed. No external assets, audio or forms. CSP disallows connections and form actions.

## Limits / pending QA
Independent Alex re-review is **pending**; no QA dispatch attempted. No independent approval or production clearance claimed.
No human visual review, physical mobile/touch test, Safari/Firefox test, screen-reader speech test, full accessibility/contrast audit, or business attribution validation. Browser mobile checks use narrow desktop emulation, not a physical handset. Network checks cover page requests, not all browser-process traffic. Direct arbitrary invalid calls to internal calculation functions are outside the slider UI contract. Fractional local jobs represent expected values. No real customers, booking systems, pricing agreements, taxes, consent process, or live outcomes tested.

## Rollback
To restore the pre-correction simulator and its evidence, copy `index.html`, `test.mjs`, `test-results.txt`, `VERIFICATION.md`, and `verifier.json` from sibling `rollback-financial-correction/` back into this directory. Preserve current evidence first. No unrelated assets or settings were changed. Reload resets all inputs; there is no saved state.

Outcome: local simulator built and local tests passed.
Evidence Path(s): `deliverables/revshare-simulator/index.html`, `test.mjs`, `test-results.txt`, `verifier.json`, `VERIFICATION.md`.
Verification Status: **partial**, independent QA pending.
Blockers: no local delivery blocker; independent Alex re-review pending.
Next Owner & Action: main reviews evidence and arranges independent QA when available; no launch authorized.

## Financial correction revision — actual additional evidence
- Existing verifier PASS; test runner exit 0, 46 named checks total. Four new formula checks include one sweep of 10,201 lead/rate combinations verifying cent reconciliation.
- Exact requested regression: 1 lead × 1% × $25 = $0.25 gross, $0.03 fee, $0.22 retained. Independent rounding of 90% is no longer used.
- Explicit $500 setup: default hotel fees $1,000 / after $4,000; default local fees $675 / after $1,075. Offline displayed fractional case with $500 setup: gross $0.25, fee $0.03, retained $0.22, setup $500.00, total $500.03, after −$499.78.
- File URL load while network disabled followed by input events and a real keyboard ArrowRight update passed. All six displayed amounts asserted, not just internal formula values.
- Replaced both fixed 150ms waits with bounded readiness checks: expected URL, complete document, initialized default result and update function, within 10 seconds (25ms polling interval). Navigation resets through about:blank to avoid stale matching state.
- Revenue basis now explicitly excludes refunds, cancellations, taxes, pass-through charges, and non-attributable revenue; inputs must already be net of these exclusions. No automatic deductions claimed. Custom setup explicitly labeled sensitivity, not approved offer.
- Existing 360/740/1440 layout, keyboard, tab, boundary, local HTTP, and offline tests retained. No independent QA or live financial accounting certification claimed; existing physical-device/screen-reader/browser limitations still apply.
- Changed only this demo's HTML/test/evidence and added its rollback snapshot. No external actions, deployment, spend, delegation or board writes.

Lesson: reconcile financial displays in integer cents using one rounded fee and subtraction; independently formatting complementary percentages can create money that does not exist. Test fractional-cent fee cases and every displayed total together.
