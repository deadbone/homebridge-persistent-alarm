# Changelog

## 2027-01-01 — Alarm startup and recovery (beta)

- Skip invalid alarms without stopping Homebridge. Keep their cached accessories and saved schedules. Explain the positive delay requirement in settings.
- Give the home hub 60 seconds to reconnect before emitting one event for overdue occurrences.
- Recheck absolute deadlines every 30 seconds to account for clock corrections.
- Schedule the motion reset before writing to disk.
- Continue restoring other alarms after a restoration error.

## 2027-01-01 — Homebridge transport metadata

- Add the `supports-hap` npm keyword so Homebridge can identify the plugin's HomeKit transport. Runtime behavior and configuration are unchanged.

## 2026-12-17 — Package metadata and documentation

- Use the public alias for package authorship and copyright. Refer to the manifest for compatibility and to npm for releases.

## 2026-12-17 — Development tools

- Update ESLint, typescript-eslint, @types/node and rimraf.

## 2026-12-04 — License and dependencies

- Include the full Apache License in the npm package.
- Update development dependencies, including Homebridge, TypeScript and Vitest.

## 2026-11-21 — Node.js compatibility

- Validate the expanded Node.js support range with Homebridge.

## 2026-11-20 — Schedule recovery tests

- Test restoration of legacy schedules, removal of obsolete alarms and saving new schedules after malformed state files.

## 2026-11-07 — Checking for updates

- Document how to check the current stable version on npm in the English and French README sections.

## 2026-07-22 — Serialized writes

- Serialize persistent state writes and use unique temporary files to avoid overlapping save collisions.
- Catch and log HomeKit trigger/reset switch update failures while restoring switch state to OFF.
- Add persistence coverage for concurrent saves.

## 2026-07-22 — Startup error handling

- Harden Homebridge verification readiness by catching and logging asynchronous startup and scheduler errors.
- Remove personal wording from README behavior headings.
- Add scheduler coverage for async due-handler error reporting.

## 2026-07-21 — First stable release

- Add optional `accessoryNames` overrides for trigger, motion, reset, and countdown HomeKit accessory display names.
- Add optional `homekitExposure.remainingTime` support for a status-only countdown accessory that exposes HomeKit `Remaining Duration`.
- Promote the package from alpha prereleases to the first stable release.

## Maximum delay

- Limit `delay.hours` to 168 hours in both validation and Homebridge UI schema.

## Structured delay

- Replace public `delaySeconds` configuration with a structured `delay` object containing `hours`, `minutes`, and `seconds`.
- Keep normalized internal scheduling in seconds while simplifying Homebridge UI entry for hour-based alarms.

## Overlapping alarms

- Allow repeated alarms even when `motionDurationSeconds` is greater than or equal to `delaySeconds`.
- Force a clean OFF then ON motion update for overlapping repeated triggers and cancel the previous sensor reset timer before scheduling the next reset.

## One-shot validation

- Fixed configuration validation so one-shot alarms may use a motion duration longer than the delay.
- Initially kept the overlap guard for repeated alarms. A later alpha relaxed that restriction.

## Initial platform

- Initial implementation of the Persistent Alarm dynamic platform.
- Added persistent absolute-time schedules, repeat modes, restart recovery, HomeKit accessories, tests, documentation, workflows, and npm package verification.
