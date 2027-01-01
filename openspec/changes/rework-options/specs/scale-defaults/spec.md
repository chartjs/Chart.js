## Purpose

Where a scale option comes from when the chart does not set it, and when it is read.

## ADDED Requirements

### Requirement: Scale options follow the defaults at update

A scale option that the chart does not set SHALL take its value from the defaults as they are when the chart is updated.

#### Scenario: Colour defaults changed

- **WHEN** a chart exists, `Chart.defaults.scale.grid.color`, `Chart.defaults.color` or `Chart.defaults.borderColor` is changed, and the chart is updated
- **THEN** the grid lines, axis borders, tick labels and scale titles that set no colour use the new value

#### Scenario: The chart sets the option

- **WHEN** the chart sets `scales.x.grid.color`, the default changes, and the chart is updated
- **THEN** the x scale keeps its colour and the y scale follows the default

#### Scenario: A scale type's default changed

- **WHEN** a default of one scale type is changed and the chart is updated
- **THEN** scales of that type that do not set the option use the new value

#### Scenario: The default position changed

- **WHEN** the chart gives its y scale no position, `Chart.defaults.scales.linear.position` is set to `'right'`, and the chart is updated
- **THEN** the y axis is on the right, and on the left again at the update after the default is removed

#### Scenario: A position that does not fit the axis

- **WHEN** the x scale's position is `'left'`, in the chart or in the defaults
- **THEN** it counts as not set, and the axis is at the bottom unless a default that fits says otherwise

#### Scenario: A default date format

- **WHEN** `Chart.defaults.scales.time.time.displayFormats.month` is set, and a chart with a time scale is created and updated several times
- **THEN** month ticks use that format after creation and after every update, also when the chart sets a format for another unit

#### Scenario: A default date format that is an object

- **WHEN** the date adapter's format for months is `{month: 'short', year: 'numeric'}` and the default is `{month: 'long'}`
- **THEN** ticks read "January 2020" before and after an update, and "January 20" when the chart sets `{year: '2-digit'}`

#### Scenario: A default date format changed

- **WHEN** the default format is changed or removed and the chart is updated
- **THEN** the ticks use the new default, or the date adapter's format when there is none

#### Scenario: A date format in the defaults of all scales

- **WHEN** `Chart.defaults.scale.time` is `{displayFormats: {month: 'MM/YY'}}` and a chart with a time scale is created
- **THEN** month ticks use that format, not the date adapter's

#### Scenario: Nothing changed

- **WHEN** neither the defaults nor the chart's configuration changed
- **THEN** an update draws the same chart, and a new chart draws what it drew before this change

### Requirement: An update resolves scale defaults as a new chart would

The defaults a scale takes from the chart type and from the types of the datasets that use it SHALL be decided again at every update. A scale that no dataset uses SHALL keep the defaults it had until a dataset uses it or its options are replaced.

#### Scenario: The chart type changes

- **WHEN** a line chart's type is changed to bar and the chart is updated
- **THEN** its index axis is offset and its value axis begins at zero, and both revert when the type is changed back

#### Scenario: A dataset of another type is added

- **WHEN** a bar dataset is added to a line chart and the chart is updated
- **THEN** the scales it uses take the bar defaults that the chart does not set

#### Scenario: A scale only a dataset implies

- **WHEN** a scatter chart without scale options has a line dataset
- **THEN** its x scale is a category scale, as the line dataset asks, not a linear one, and still shows its labels after two updates

#### Scenario: The last dataset is removed

- **WHEN** all datasets of a line, bar or radar chart are removed and the chart is updated
- **THEN** its scales keep their type and defaults, and a category axis still shows its labels

#### Scenario: A scale no dataset uses

- **WHEN** a bar chart is given `y: {}` and a linear scale `y2` that no dataset uses, its type is changed to line, and it is updated
- **THEN** `y` takes the line chart's `beginAtZero: false`, and `y2` keeps `beginAtZero: true`

#### Scenario: The options of an unused scale are replaced

- **WHEN** `chart.options.scales.y2 = {type: 'linear'}`, or a new `chart.options` with such a `y2`, is then given to that chart and it is updated
- **THEN** `y2` has the line chart's `beginAtZero: false`

#### Scenario: A radar chart becomes a line chart

- **WHEN** the type of a radar chart that has datasets, options for its scale `r`, or both, is changed to line and the chart is updated
- **THEN** the radial scale stays radial, and the scales `x` and `y` are added when the chart has datasets

### Requirement: A scale's id does not choose its defaults

A scale SHALL take the defaults of its own type also when its id is the name of another scale type.

#### Scenario: A linear scale called time

- **WHEN** a linear scale with the id `time` shows data from 3 to 97
- **THEN** it begins at 0 and ends at 100, as it does under another id

#### Scenario: A scale called format

- **WHEN** a dataset uses a y scale with the id `format`, `displayFormats`, `tooltipFormat` or `adapters`
- **THEN** it has the grid, ticks and limits it has under another id

### Requirement: Options handed to a date adapter or a number format are complete

An object option that the chart hands to a date adapter or a number format SHALL hold the chart's keys and, for the keys the chart does not set, the defaults'.

#### Scenario: Adapter options in the defaults and in the chart

- **WHEN** the default adapter options are `{zone: 'utc'}` and the chart gives `{locale: 'de'}`
- **THEN** the date adapter gets both

#### Scenario: Adapter options changed on a chart

- **WHEN** `chart.options.scales.x.adapters.date = {locale: 'fr'}` is followed by two updates
- **THEN** the date adapter uses `fr` after both

#### Scenario: An object inside the adapter options

- **WHEN** both the defaults and the chart give an adapter option that is an object with functions, such as a locale
- **THEN** the adapter gets the chart's object, without keys of the default's, and the chart calls none of its functions

#### Scenario: An adapter that writes into its options

- **WHEN** the date adapter writes a key into the options object it was given
- **THEN** the chart's options and the defaults do not get that key

#### Scenario: A tooltip format that is an object

- **WHEN** the default `time.tooltipFormat` is `{month: 'long'}` and the chart gives `{year: 'numeric'}`
- **THEN** the date adapter gets both keys

#### Scenario: Number format

- **WHEN** the default `ticks.format` is `{style: 'currency', currency: 'EUR'}` and the chart sets only the number of digits
- **THEN** the labels keep the euro sign and use the chart's digits

### Requirement: The chart's scale options are its own

The scale options a chart stores SHALL hold what the chart was given, and the objects the user passed SHALL not be modified.

#### Scenario: One options object for two charts

- **WHEN** one options object is used for a bar chart and then for a line chart
- **THEN** the line chart's scales carry no bar defaults

#### Scenario: The user's objects

- **WHEN** a chart is created or updated
- **THEN** the scale objects the user passed in `options.scales` have the keys they had before

#### Scenario: Documented ways to change a scale

- **WHEN** `chart.options.scales.y.min = 0`, `chart.options.scales.y = {type: 'logarithmic'}` or `chart.options.scales = {…}` is followed by an update
- **THEN** the chart uses the new values, and takes everything it did not give from the defaults

#### Scenario: Replacing the chart's options

- **WHEN** a bar chart has a line dataset on a scale `y1` that only the dataset names, and `chart.options = {scales: {y1: {}}}` is followed by an update
- **THEN** `y1` begins at zero, as in a new chart with those options

#### Scenario: Writing through the stored config

- **WHEN** `chart.config.options.scales.y.min = 5` is followed by an update
- **THEN** the y scale starts at 5

#### Scenario: Listing a scale's options

- **WHEN** the keys of `chart.options.scales.x` or of the scale's `options` are listed
- **THEN** they are `axis`, `id` and the keys the chart set; every other option, `position` included, is still readable by name

#### Scenario: Nested objects of the stored config

- **WHEN** the chart did not set `scales.x.grid` and `chart.config.options.scales.x.grid` is read
- **THEN** it is undefined, while `chart.options.scales.x.grid.color` gives the default and can be assigned

#### Scenario: Scales swapped

- **WHEN** the options of `x` and `y` are assigned to each other's id, the index axis is changed, and the chart is updated
- **THEN** each scale has the axis of its id, and the bars have a width

#### Scenario: A stored scale for an id of the other axis

- **WHEN** a dataset has `yAxisID: 'foo'`, and `chart.config.options.scales.foo = chart.config.options.scales.x`, or the same through `chart.options`, is followed by an update
- **THEN** `foo` is a vertical linear scale

#### Scenario: A stored scale for an id with no axis of its own

- **WHEN** no dataset names `second`, and `chart.config.options.scales.second = chart.config.options.scales.y` is followed by an update
- **THEN** `second` is a vertical scale

#### Scenario: A stored scale that only a dataset implied

- **WHEN** a bar chart has no scale options, and `chart.config.options.scales.y2 = chart.config.options.scales.y` is followed by an update
- **THEN** `y2` has the bar chart's `beginAtZero: true`

#### Scenario: A stored scale with an axis of its own

- **WHEN** the chart was given `left: {axis: 'y'}`, and `chart.config.options.scales.x2 = chart.config.options.scales.left` is followed by an update
- **THEN** `x2` is a vertical scale, as the chart gave

#### Scenario: A scale of another chart

- **WHEN** a chart set `ticks.padding` for its x scale, and a new line chart is created with `scales: {y: a.options.scales.x}` from it
- **THEN** `y` has that padding and is a linear scale

#### Scenario: A scale is taken away

- **WHEN** a scale that no dataset uses is set to `undefined`, `null` or `false` and the chart is updated
- **THEN** the scale is gone and the other scales are as before

#### Scenario: One scale's options for another scale

- **WHEN** the chart set `ticks.padding` for `x`, and `chart.options.scales.y = chart.options.scales.x` is followed by an update
- **THEN** `y` has that padding and keeps its own axis, type and defaults

#### Scenario: One object under two ids

- **WHEN** `chart.config.options.scales.y2 = chart.config.options.scales.y` is run, the chart is updated, and then the minimum of `y2` is changed and the chart updated again
- **THEN** the minimum of `y` does not change

### Requirement: An undefined scale option is not set

A scale option given as `undefined` SHALL resolve as if the chart did not set it.

#### Scenario: beginAtZero undefined on a bar chart

- **WHEN** a bar chart has `scales.y.beginAtZero: undefined` and data from 10 to 12
- **THEN** the y scale begins at zero, as it does without the key
