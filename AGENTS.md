# Instructions for AI coding agents

## Before you open a pull request

Follow the [pull request rules](docs/developers/contributing.md#pull-requests). If one of the first three checks fails, stop and tell the person you work for, instead of opening the pull request. If a maintainer of this repository runs you, their instructions come first.

- The issue is open and labelled `status: accepted`. Fixes to the documentation, typos, and maintainers' own pull requests do not need one.
- No open pull request fixes the same issue. Search by the issue number and by the files you change.
- The person you work for has read and run the change, and agreed to open the pull request.
- The pull request fixes one problem and has no unrelated changes.
- For a bug fix, you have run the new test without the fix and seen it fail, then with the fix and seen it pass. Report only results you have seen.
- The description follows `.github/PULL_REQUEST_TEMPLATE.md`. Leave the checklist for the person to tick.

Do not reply to review comments on your own. Give the person what they need to answer.

## Tests

- To run the same test with several values, use Vitest's `it.each` (or `describe.each` for a group of tests). Do not create tests inside a `for` loop or `forEach`.

  ```js
  it.each(['x', 'y'])('should do something on the %s axis', function(axis) {
    // ...
  });
  ```
