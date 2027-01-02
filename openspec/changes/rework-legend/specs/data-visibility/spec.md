## Purpose

How hidden data items behave when an axis measures the data.

## ADDED Requirements

### Requirement: Hidden bars do not count towards the value axis

A bar data item hidden with `toggleDataVisibility` or with `hide(datasetIndex, dataIndex)` SHALL NOT count towards the value axis' minimum and maximum. A hidden bar SHALL NOT count towards its stack's totals. The index axis SHALL keep all its categories. Other chart types SHALL keep their axes as before, except that their items in a stack shared with bars stack without the hidden bar.

#### Scenario: Hide the largest bar

- **WHEN** a bar chart has data `[10, 100]` and item 1 is hidden, with `toggleDataVisibility(1)` or with `hide(0, 1)`
- **THEN** the value axis ends below 100
- **AND** the category axis still shows both categories

#### Scenario: Show it again

- **WHEN** the item is shown again
- **THEN** the value axis reaches 100 again

#### Scenario: Hide a bar under another in a stack

- **WHEN** a stacked bar chart has datasets `[10, 100]` and `[5, 30]` and `hide(0, 1)` is called
- **THEN** the second dataset's bar at index 1 spans 0 to 30
- **AND** the value axis ends below 100

#### Scenario: A line on the same stack

- **WHEN** a bar and a line dataset share a stack and a bar is hidden
- **THEN** the line's point at that index stacks without the bar's value
