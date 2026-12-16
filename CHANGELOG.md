# Changelog

## 0.1.7-beta.0

- Update ESLint to 10.17.0, typescript-eslint to 8.76.0, @types/node to 24.19.5 and rimraf to 6.1.5.

## 0.1.6

- Include the full Apache-2.0 license in the npm package.
- Update development dependencies, including Homebridge 2.5.1, TypeScript 6, and Vitest 5.

## 0.1.5

- Validate the plugin on Node.js 26 with Homebridge 2.5.0.

## 0.1.4

- Test restoration of legacy schedules, removal of obsolete alarms and saving new schedules after malformed state files.

## 0.1.3

- Document how to check the current stable version on npm in the English and French README sections.

## 0.1.2

- Serialize persistent state writes and use unique temporary files to avoid overlapping save collisions.
- Catch and log HomeKit trigger/reset switch update failures while restoring switch state to OFF.
- Add persistence coverage for concurrent saves.

## 0.1.1

- Harden Homebridge verification readiness by catching and logging asynchronous startup and scheduler errors.
- Remove personal wording from README behavior headings.
- Add scheduler coverage for async due-handler error reporting.

## 0.1.0

- Add optional `accessoryNames` overrides for trigger, motion, reset, and countdown HomeKit accessory display names.
- Add optional `homekitExposure.remainingTime` support for a status-only countdown accessory that exposes HomeKit `Remaining Duration`.
- Promote the package from alpha prereleases to the first stable release.

## 0.1.0-alpha.4

- Limit `delay.hours` to 168 hours in both validation and Homebridge UI schema.

## 0.1.0-alpha.3

- Replace public `delaySeconds` configuration with a structured `delay` object containing `hours`, `minutes`, and `seconds`.
- Keep normalized internal scheduling in seconds while simplifying Homebridge UI entry for hour-based alarms.

## 0.1.0-alpha.2

- Allow repeated alarms even when `motionDurationSeconds` is greater than or equal to `delaySeconds`.
- Force a clean OFF then ON motion update for overlapping repeated triggers and cancel the previous sensor reset timer before scheduling the next reset.

## 0.1.0-alpha.1

- Fixed configuration validation so one-shot alarms may use a motion duration longer than the delay.
- Initially kept the overlap guard for repeated alarms; this was relaxed in `0.1.0-alpha.2`.

## 0.1.0-alpha.0

- Initial implementation of the Persistent Alarm dynamic platform.
- Added persistent absolute-time schedules, repeat modes, restart recovery, HomeKit accessories, tests, documentation, workflows, and npm package verification.
