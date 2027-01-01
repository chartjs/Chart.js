## Purpose

How a bar is painted: which areas its border and background cover, and what the canvas context holds after bars are drawn.

## ADDED Requirements

### Requirement: The border and background cover the bar's areas

A bar's border and background SHALL cover the same areas for every combination of per-side border widths, skipped borders, corner radii and inflate amount. Only edge antialiasing MAY differ between ways of painting them.

#### Scenario: A bar with a border skipped at the base

- **WHEN** a vertical bar with `borderWidth: 2` and `borderSkipped: 'start'` is drawn
- **THEN** the border covers the top, left and right sides and not the base
- **THEN** the background covers the inner area, grown by the inflate amount on the bordered sides only

#### Scenario: A bar without a border

- **WHEN** a bar with `borderWidth: 0` and `borderRadius: 0` is drawn
- **THEN** its image matches the existing reference images within their tolerances

### Requirement: Drawing a bar dataset leaves the context as it was

After the bars of a dataset are drawn, the context's fill style, clip region and transform SHALL be what they were before, whether the dataset clip is on or off.

#### Scenario: A bar dataset with the clip off

- **WHEN** a bar dataset with `clip: false` is drawn
- **THEN** a plugin's `afterDatasetDraw` sees the fill style the context had before the dataset was drawn
