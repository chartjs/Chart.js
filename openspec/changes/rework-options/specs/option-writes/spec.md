## Purpose

What writing, assigning, copying and deleting the options of a chart changes.

## ADDED Requirements

### Requirement: Deleting an option returns it to its default

Deleting an option through `chart.options` SHALL remove only what the chart set.

#### Scenario: The chart did not set the option

- **WHEN** `delete chart.options.scales.y.grid.lineWidth` or `delete chart.options.plugins.legend.labels.boxWidth` is run and the chart did not set the option
- **THEN** nothing changes, in this chart, in another chart or in `Chart.defaults`

#### Scenario: The chart set the option

- **WHEN** an option that the chart was given, or that was written later, is deleted
- **THEN** it reads as the default at once and after the next update

#### Scenario: A whole object

- **WHEN** the chart set options in `scales.y.grid`, and `delete chart.options.scales.y.grid` is followed by an update
- **THEN** every grid option of the y scale is the default

### Requirement: Options read from a chart can be assigned

Options read from a chart SHALL be usable as values in the options of that chart or of another one.

#### Scenario: Assigned to the same place

- **WHEN** `y.grid = y.grid` is run on the scales of a chart that did not set `grid`
- **THEN** nothing changes, the grid options can be read and written at once, and they follow the defaults at the next update

#### Scenario: A copy with one change

- **WHEN** `y.grid = {...y.grid, color: 'red'}` is followed by an update
- **THEN** the grid is red and its other options are as before

#### Scenario: Scales copied after a write

- **WHEN** `chart.options.scales.x.ticks.maxTicksLimit = 4` and an update are followed by `chart.options.scales = {...chart.options.scales}` and an update
- **THEN** the limit is 4 and the types of the scales are as before

#### Scenario: Assigned to another place

- **WHEN** the chart set `scales.x.title`, and `y.title = x.title` is followed by an update
- **THEN** the y scale has the title options of the x scale, and a later write to one does not change the other

#### Scenario: Inherited options come along

- **WHEN** `chart.options.plugins.subtitle = chart.options.plugins.title` is followed by an update
- **THEN** the subtitle has the title's bold weight, which comes from the defaults of the title

#### Scenario: A shared default changes after the assignment

- **WHEN** `y.title = x.title` is run, a title option that neither scale set is changed in `Chart.defaults.scale`, and the chart is updated
- **THEN** both titles use the new default

#### Scenario: A scriptable option

- **WHEN** the assigned options contain a function
- **THEN** it is called again at later updates

### Requirement: Written options are read at once

A value written through `chart.options` SHALL be readable there, together with the defaults around it, before the next update, and SHALL be kept when the options object was read before an update.

#### Scenario: An object is replaced

- **WHEN** `chart.options.scales.y = {type: 'linear'}` is run and `chart.options.scales.y.grid.color` is read before the next update
- **THEN** it is the default grid colour, and it can be written and deleted

#### Scenario: An options object kept over an update

- **WHEN** `const y = chart.options.scales.y` is read, the chart is updated, `y.min = -5` is run, and the chart is updated again
- **THEN** the y scale begins at -5
