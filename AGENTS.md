# Instructions for AI coding agents

## Tests

- To run the same test with several values, use Vitest's `it.each` (or `describe.each` for a group of tests). Do not create tests inside a `for` loop or `forEach`.

  ```js
  it.each(['x', 'y'])('should do something on the %s axis', function(axis) {
    // ...
  });
  ```
