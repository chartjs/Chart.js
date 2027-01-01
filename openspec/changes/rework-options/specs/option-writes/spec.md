## Purpose

What writing, assigning, copying and deleting the options of a chart changes.

## ADDED Requirements

### Requirement: Deleting an option returns it to its default

Deleting an option through `chart.options` SHALL remove only what the chart set.

#### Scenario: The chart did not set the option

- **WHEN** `delete chart.options.scales.y.grid.lineWidth` or `delete chart.options.plugins.legend.labels.boxWidth` is run and the chart did not set the option
- **THEN** nothing changes, in this chart, in another chart or in `Chart.defaults`, and the stored config gets no new object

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
- **THEN** nothing changes, the stored config gets no new object, the grid options can be read and written at once, and they follow the defaults at the next update

#### Scenario: Read before an update, assigned back after it

- **WHEN** `const g = x.grid` is read on a bar chart that did not set `grid`, the chart is updated, `x.grid = g` is run, the chart type is changed to line, and the chart is updated
- **THEN** the grid of `x` has the line chart's `offset: false`

#### Scenario: Assigned back after the defaults changed

- **WHEN** `const g = x.grid` is read on a bar chart that did not set `grid`, the chart type is changed to line, the chart is updated, and `x.grid = g` is followed by an update
- **THEN** the grid of `x` has the line chart's `offset: false`, and the stored config gets no new object

#### Scenario: Assigned back inside a plain object

- **WHEN** `const g = x.grid` is read on a bar chart that did not set `grid`, the chart type is changed to line, the chart is updated, and `chart.options.scales.x = {grid: g}` is followed by an update
- **THEN** the grid of `x` has the line chart's `offset: false`

#### Scenario: Replaced options put back

- **WHEN** the chart set `y.grid.lineWidth` to 3, `const g = y.grid` is read, `y.grid = {color: 'blue'}` and then `y.grid = g` are run, and the chart is updated
- **THEN** the grid has line width 3 and the default colour, and its other options follow the defaults

#### Scenario: Replaced options put back where nothing was set

- **WHEN** a chart did not set `grid`, `const g = y.grid` is read, `y.grid = {color: 'blue'}` is run, the chart is updated or not, and `y.grid = g` is followed by an update
- **THEN** every grid option of the y scale is the default, and the stored config has no `grid` for it

#### Scenario: Replaced options put back after a write

- **WHEN** a chart did not set `grid`, and `const g = y.grid; g.color = 'red'; y.grid = {color: 'blue'}; y.grid = g` is followed by an update
- **THEN** the grid of `y` is red

#### Scenario: Written and assigned back without an update

- **WHEN** a chart did not set `grid`, and `const g = y.grid; y.grid.color = 'red'; y.grid = g` is followed by an update
- **THEN** the grid of `y` is red

#### Scenario: Written inside a nested object and assigned back

- **WHEN** a chart did not set `plugins.title`, and `const t = chart.options.plugins.title; t.font.size = 30; chart.options.plugins.title = t` is followed by an update
- **THEN** the font size of the title is 30

#### Scenario: First written after an update, where nothing was set

- **WHEN** a chart did not set `grid`, `const g = y.grid` is read, the chart is updated, `chart.options.scales.y.grid.color = 'red'` is run, the chart is updated, and `chart.options.scales.y.grid = g` is followed by an update
- **THEN** the grid of `y` has the default colour

#### Scenario: Written after an update, where the chart had set options

- **WHEN** the chart set `y.grid.lineWidth` to 3, `const g = y.grid` is read, the chart is updated, `chart.options.scales.y.grid.color = 'red'` is run, the chart is updated, and `chart.options.scales.y.grid = g` is followed by an update
- **THEN** the grid of `y` is red with line width 3

#### Scenario: Overwritten or deleted after an update, where the chart had set the option

- **WHEN** the chart set `y.grid.lineWidth` to 7, `const g = y.grid` is read, the chart is updated, the line width is set to 11 or deleted through `chart.options`, the chart is updated, and `chart.options.scales.y.grid = g` is followed by an update
- **THEN** the line width is 11, or the default when it was deleted

#### Scenario: Switched off and put back

- **WHEN** the chart set `animation.duration` to 123, `const a = chart.options.animation` is read, `chart.options.animation = false` and an update are run, and `chart.options.animation = a` is followed by an update
- **THEN** the duration is 123

#### Scenario: Switched off and put back where nothing was set

- **WHEN** a chart did not set `interaction`, `const i = chart.options.interaction` is read, `chart.options.interaction = false` and an update are run, and `chart.options.interaction = i` is followed by an update
- **THEN** the interaction mode is the default, and the stored config has no `interaction`

#### Scenario: Switched off with undefined and put back

- **WHEN** `const t = chart.options.plugins.title; chart.options.plugins.title = undefined; chart.options.plugins.title = t` is run
- **THEN** the title options read as before, at once and after an update

#### Scenario: Deleted and put back

- **WHEN** the chart set `y.grid.lineWidth` to 3, and `const g = y.grid; delete y.grid; y.grid = g` is followed by an update
- **THEN** the grid of `y` has line width 3

#### Scenario: Assigned back after the chart options were replaced

- **WHEN** `const g = x.grid` is read on a bar chart that did not set `grid`, `chart.options = {animation: false}` is run, the chart type is changed to line, the chart is updated, and `chart.options.scales.x.grid = g` is followed by an update
- **THEN** the grid of `x` has the line chart's `offset: false`

#### Scenario: The same place on another chart

- **WHEN** `line.options.scales.x.grid = bar.options.scales.x.grid` is followed by an update of the line chart, and neither chart set `grid`
- **THEN** the grid of `x` on the line chart has the bar chart's `offset: true`

#### Scenario: Set options assigned back after a default was removed

- **WHEN** `Chart.defaults.scales.linear.grid` is `{tickLength: 5}`, the chart set `y.grid.lineWidth` to 3, `const g = y.grid` is read, that default is deleted, the chart is updated, and `y.grid = g; g.color = 'red'` is followed by an update
- **THEN** the grid of `y` is red with line width 3 and tick length 8

#### Scenario: Set options assigned back after a default was added

- **WHEN** the chart set `y.grid.lineWidth` to 3, `const g = y.grid` is read, `Chart.defaults.scales.linear.grid` is set to `{tickLength: 5}`, the chart is updated, and `y.grid = g; g.color = 'red'` is followed by an update
- **THEN** the grid of `y` is red with line width 3 and tick length 5

#### Scenario: All scales read before an update

- **WHEN** `const s = chart.options.scales` is read, the chart is updated, `chart.options.scales = s` and `s.y.min = -5` are run, and the chart is updated
- **THEN** the y scale begins at -5

#### Scenario: All scales of another chart

- **WHEN** the options of all scales of a bar chart are assigned to a line chart and the line chart is updated
- **THEN** it has what the bar chart set for its scales, and keeps the types and defaults of a line chart

#### Scenario: A copy with one change

- **WHEN** `y.grid = {...y.grid, color: 'red'}` is followed by an update
- **THEN** the grid is red and its other options are as before

#### Scenario: Scales copied after a write

- **WHEN** `chart.options.scales.x.ticks.maxTicksLimit = 4` and an update are followed by `chart.options.scales = {...chart.options.scales}` and an update
- **THEN** the limit is 4 and the types of the scales are as before

#### Scenario: Scales copied after the chart type changed

- **WHEN** a radar chart with a dataset and no scale options is changed to line and updated, and `chart.options.scales = {...chart.options.scales}` is followed by an update
- **THEN** the scale `r` is still a radial linear scale

#### Scenario: Assigned to another place

- **WHEN** the chart set `scales.x.title`, and `y.title = x.title` is followed by an update
- **THEN** the y scale has the title options of the x scale, and a later write to one does not change the other

#### Scenario: Outside the scales

- **WHEN** the chart set `elements.point.radius` to 5, and `chart.options.plugins.foo = chart.options.elements.point` is followed by `chart.options.elements.point.radius = 9`
- **THEN** `chart.options.plugins.foo.radius` is 5

#### Scenario: To a place with a default of its own

- **WHEN** the chart set `options.font` to `{weight: 'normal', size: 20}`, and `chart.options.plugins.title.font = chart.options.font` is followed by an update
- **THEN** the title has weight `normal` and size 20

#### Scenario: Written and then assigned

- **WHEN** a chart did not set `grid`, and `const g = y.grid; g.color = 'red'; x.grid = g` is followed by an update
- **THEN** the grid of `x` is red

#### Scenario: Inside a plain object

- **WHEN** the chart set `elements.point.radius` to 5, `const o = {point: chart.options.elements.point}; chart.options.plugins.foo = o` is run, and `elements.point.radius` is then set to 9
- **THEN** `chart.options.plugins.foo.point.radius` is 5, and `o` is not modified

#### Scenario: Written past chart.options

- **WHEN** `chart.config.options.scales.y.title = chart.options.scales.x.title` is followed by an update
- **THEN** the y scale has the title of the x scale

#### Scenario: Inherited options come along

- **WHEN** `chart.options.plugins.subtitle = chart.options.plugins.title` is followed by an update
- **THEN** the subtitle has the title's bold weight, which comes from the defaults of the title

#### Scenario: Options of another chart with its own root font

- **WHEN** chart `a` set `options.font.size` to 33, chart `b` did not, and `b.options.plugins.subtitle = a.options.plugins.title` is followed by an update of `b`
- **THEN** the font size of the subtitle is 33

#### Scenario: Options of another chart, to a chart with its own root font

- **WHEN** chart `b` set `options.font.size` to 33, chart `a` did not, and `b.options.plugins.subtitle = a.options.plugins.title` is followed by an update of `b`
- **THEN** the font size of the subtitle is 12, as in chart `a`

#### Scenario: Nothing to bring

- **WHEN** a line chart did not set `grid`, and `x.grid = y.grid` is followed by an update
- **THEN** the stored config has no `grid` for `x`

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
