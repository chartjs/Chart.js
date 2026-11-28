import defaults from '../core/core.defaults.js';
import Element from '../core/core.element.js';
import layouts from '../core/core.layouts.js';
import {addRoundedRectPath, drawPointLegend, renderText} from '../helpers/helpers.canvas.js';
import {
  _isBetween,
  _isClickEvent,
  callback as call,
  clipArea,
  getRtlAdapter,
  isArray,
  overrideTextDirection,
  restoreTextDirection,
  toFont,
  toPadding,
  unclipArea,
  valueOrDefault,
} from '../helpers/index.js';
import {_alignStartEnd, _textX, _toLeftRightCenter} from '../helpers/helpers.extras.js';
import {toTRBLCorners} from '../helpers/helpers.options.js';
import {Color} from '@kurkle/color';
import type {AnyObject} from '../types/basic.js';
import type {TRBL} from '../types/geometric.js';
import type {
  Chart,
  ChartArea,
  ChartEvent,
  ChartType,
  FontSpec,
  LayoutItem,
  LayoutPosition,
  LegendItem,
  LegendOptions,
  TextAlign,
} from '../types/index.js';

type PublicLegendOptions = LegendOptions<ChartType>;
type WithResolvedFont<T> = Omit<T, 'font'> & {font: Partial<FontSpec>};
type LegendCallback<R = void> = (this: Legend, ...args: unknown[]) => R;

/**
 * The legend options as the plugin reads them. They are resolved, so a font is
 * an object and not a scriptable option, and a title may have several lines.
 * The callbacks are only handed to `callback()`, which takes them untyped.
 */
interface LegendOpts extends Omit<PublicLegendOptions, 'labels' | 'title' | 'navigation' | 'onClick' | 'onHover' | 'onLeave' | 'textDirection'> {
  labels: WithResolvedFont<Omit<PublicLegendOptions['labels'], 'generateLabels'>> & {generateLabels: LegendCallback<LegendItem[]>};
  title: WithResolvedFont<Omit<PublicLegendOptions['title'], 'text'>> & {text: string | string[]};
  // The padding is read like a TRBL, where `x` and `y` set both sides.
  navigation: WithResolvedFont<Omit<PublicLegendOptions['navigation'], 'padding'>> & {padding: number | TRBL};
  onClick: LegendCallback;
  onHover: LegendCallback;
  onLeave: LegendCallback;
  textDirection: 'ltr' | 'rtl';
  events?: string[];
}

type LegendLabelOptions = LegendOpts['labels'];
type LegendFont = ReturnType<typeof toFont>;

/**
 * What every legend item shares: the label font and the symbol, resolved once
 * in `fit()` so that drawing uses what the items were laid out with.
 */
interface LegendLabelLayout {
  font: LegendFont;
  boxWidth: number;
  boxHeight: number;
  /** The height of a one-line item. */
  itemHeight: number;
  /** The symbol is a point style, else a box. */
  usePointStyle: boolean;
  pointStyleWidth: number;
}

/**
 * Where a legend item sits and how large it is. `fit()` stores the size, the
 * row (horizontal legend) or column (vertical legend) and the text width;
 * `adjustHitBoxes()` moves the box to its position on the canvas and stores
 * where the symbol and the text are drawn. Drawing reads only these.
 */
interface LegendHitBox {
  left: number;
  top: number;
  width: number;
  height: number;
  row?: number;
  col?: number;
  /**
   * The width the item takes in its row: its own width, or the width of the
   * widest item when the navigation grid aligns the items.
   * @private
   */
  _cellWidth: number;
  /**
   * The height the item takes in its column: its own height, or the height of
   * the tallest item when the navigation grid aligns the items.
   * @private
   */
  _cellHeight: number;
  /**
   * @private
   */
  _text: {
    /** The width `fit()` measured. */
    width: number;
    /** Where the first line is drawn, after right-to-left mirroring. */
    x: number;
    y: number;
    align: CanvasTextAlign;
  };
  /**
   * The symbol's top left corner, or its center when the labels use point
   * styles, after right-to-left mirroring.
   * @private
   */
  _symbol: {
    x: number;
    y: number;
  };
}

interface LegendColumnSize {
  width: number;
  height: number;
}

/**
 * A row (horizontal legend) or a column (vertical legend) of legend items,
 * as the navigation splits them into pages.
 */
interface LegendNavigationBlock {
  /** The index of the first item. */
  start: number;
  /** The index after the last item. */
  end: number;
  width: number;
  height: number;
  /** The bottom of the row, from the top of the first row. */
  bottom?: number;
  /** The right of the column, from the left of the first column. */
  right?: number;
}

interface LegendNavigationButton {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface LegendNavigationState {
  /** The index of the current page. */
  page: number;
  totalPages: number;
  /** The width of every item when the grid aligns them horizontally, else 0. */
  itemWidth: number;
  /** The height of every item when the grid aligns them vertically, else 0. */
  itemHeight: number;
  navWidth: number;
  navHeight: number;
  /** The number of rows or columns on a page. */
  maxBlocks: number;
  blocks: LegendNavigationBlock[];
  /** The page count label. */
  text: string;
  prev: LegendNavigationButton;
  next: LegendNavigationButton;
  /** The legend items on the current page. */
  legendItems: LegendItem[];
  /**
   * @private
   */
  _width: number;
  /**
   * @private
   */
  _height: number;
  /**
   * @private
   */
  _maxWidth: number;
  /**
   * @private
   */
  _maxHeight: number;
}

const getBoxSize = (labelOpts: LegendLabelOptions, fontSize: number) => {
  let {boxHeight = fontSize, boxWidth = fontSize} = labelOpts;

  if (labelOpts.usePointStyle) {
    boxHeight = Math.min(boxHeight, fontSize);
    boxWidth = labelOpts.pointStyleWidth || Math.min(boxWidth, fontSize);
  }

  return {
    boxWidth,
    boxHeight,
    itemHeight: Math.max(fontSize, boxHeight)
  };
};

const itemsEqual = (a: LegendItem | null, b: LegendItem | null) => a !== null && b !== null && a.datasetIndex === b.datasetIndex && a.index === b.index;

function getAlignedHitBox(x: number, textWidth: number, boxWidth: number, fontSize: number, textAlign: TextAlign, right: number) {
  const textX = _textX(textAlign, x + boxWidth + fontSize / 2, right, false);
  const textLeft = textX - (textAlign === 'center' ? textWidth / 2 : textAlign === 'right' ? textWidth : 0);
  const left = Math.min(x, textLeft);
  // Cover both the symbol and the aligned text in LTR coordinates.
  return {left, width: Math.max(x + boxWidth, textLeft + textWidth) - left};
}

/**
 * The text alignment of an item: its own, or else the labels' one, which is
 * written back to the item because users read `legendItems[i].textAlign`.
 */
function applyItemTextAlign(item: LegendItem | undefined, labelAlign: TextAlign): TextAlign {
  // The labels are built again after fit(), so there can be fewer items than hit boxes.
  if (!item) {
    return labelAlign;
  }
  return item.textAlign || (item.textAlign = labelAlign);
}

/**
 * What `adjustHitBoxes()` reads once to place every item.
 */
interface ItemPlacement {
  layout: LegendLabelLayout;
  rtlHelper: ReturnType<typeof getRtlAdapter>;
  rtl: boolean;
}

/**
 * Store where an item's symbol and text are drawn.
 * @param placement - what every item shares
 * @param hitbox - the item's hit box, with its final top
 * @param textAlign - the alignment of the item's text
 * @param x - the left edge of the item, before right-to-left mirroring
 * @param right - the right end of the item's text area, before mirroring
 */
function placeItem({layout: {font, boxWidth, boxHeight, itemHeight, usePointStyle}, rtlHelper, rtl}: ItemPlacement, hitbox: LegendHitBox, textAlign: TextAlign, x: number, right: number) {
  const halfFontSize = font.size / 2;
  const y = hitbox.top;
  const realX = rtlHelper.x(x);
  const symbol = hitbox._symbol;
  const text = hitbox._text;

  if (usePointStyle) {
    symbol.x = rtlHelper.xPlus(realX, boxWidth / 2);
    symbol.y = y + halfFontSize;
  } else {
    // Center the box when it is lower than the font.
    symbol.x = rtlHelper.leftForLtr(realX, boxWidth);
    symbol.y = y + Math.max((font.size - boxHeight) / 2, 0);
  }

  // The canvas alignment, which is mirrored for right-to-left, places the text.
  text.align = rtlHelper.textAlign(textAlign);
  text.x = rtlHelper.x(_textX(text.align, x + boxWidth + halfFontSize, right, rtl));
  text.y = y + itemHeight / 2;
}

/**
 * Widen and move the hit box of a vertical legend item so that it covers the
 * symbol and the aligned text, then mirror it for right-to-left.
 * @param placement - what every item shares
 * @param hitbox - the item's hit box
 * @param textAlign - the alignment of the item's text
 * @param x - the left edge of the item, before right-to-left mirroring
 * @param right - the right end of the item's text area, before mirroring
 */
function coverAlignedText({layout: {font, boxWidth}, rtlHelper}: ItemPlacement, hitbox: LegendHitBox, textAlign: TextAlign, x: number, right: number) {
  const aligned = getAlignedHitBox(x, hitbox._text.width, boxWidth, font.size, textAlign, right);
  hitbox.width = aligned.width;
  hitbox.left = rtlHelper.leftForLtr(rtlHelper.x(aligned.left), hitbox.width);
}
export class Legend extends Element<AnyObject, LegendOpts> implements LayoutItem {

  _added: boolean;
  // Contains hit boxes for each dataset (in dataset order)
  legendHitBoxes: LegendHitBox[];
  /**
   * @private
   */
  _hoveredItem: LegendItem | null;
  // Are we in doughnut mode which has a different data type
  doughnutMode: boolean;
  chart: Chart;
  ctx: CanvasRenderingContext2D;
  legendItems: LegendItem[];
  columnSizes: LegendColumnSize[];
  lineWidths: number[];
  maxHeight: number;
  maxWidth: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  height: number;
  width: number;
  _margins: ChartArea;
  position: LayoutPosition;
  weight: number;
  fullSize: boolean;
  /**
   * @private
   */
  _labelLayout: LegendLabelLayout;
  /**
   * The navigation state, or undefined when the navigation is disabled.
   */
  navigation: LegendNavigationState | undefined;

  constructor(config: {ctx: CanvasRenderingContext2D; options: LegendOpts; chart: Chart}) {
    super();

    this._added = false;
    this.legendHitBoxes = [];
    this._hoveredItem = null;
    this.doughnutMode = false;

    this.chart = config.chart;
    this.options = config.options;
    this.ctx = config.ctx;
    this.legendItems = undefined;
    this.columnSizes = undefined;
    this.lineWidths = undefined;
    this.maxHeight = undefined;
    this.maxWidth = undefined;
    this.top = undefined;
    this.bottom = undefined;
    this.left = undefined;
    this.right = undefined;
    this.height = undefined;
    this.width = undefined;
    this._margins = undefined;
    this.position = undefined;
    this.weight = undefined;
    this.fullSize = undefined;
    this._labelLayout = undefined;
    this.navigation = undefined;
  }

  update(maxWidth: number, maxHeight: number, margins: ChartArea) {
    this.maxWidth = maxWidth;
    this.maxHeight = maxHeight;
    this._margins = margins;

    this.setDimensions();
    this.buildLabels();
    this.buildNavigation();
    this.fit();
  }

  setDimensions() {
    if (this.isHorizontal()) {
      this.width = this.maxWidth;
      this.left = this._margins.left;
      this.right = this.width;
    } else {
      this.height = this.maxHeight;
      this.top = this._margins.top;
      this.bottom = this.height;
    }
  }

  buildLabels() {
    const labelOpts = this.options.labels;
    let legendItems: LegendItem[] = call(labelOpts.generateLabels, [this.chart], this) || [];

    if (labelOpts.filter) {
      legendItems = legendItems.filter((item) => labelOpts.filter(item, this.chart.data));
    }

    if (labelOpts.sort) {
      legendItems = legendItems.sort((a, b) => labelOpts.sort(a, b, this.chart.data));
    }

    if (this.options.reverse) {
      legendItems.reverse();
    }

    this.legendItems = legendItems;
    this._computeNavigation();
  }

  /**
   * Create the navigation state, keeping the current page, and reset what is
   * computed again on every update.
   * @private
   */
  _initNavigation(): LegendNavigationState {
    const navigation = this.navigation || (this.navigation = {
      page: 0,
      totalPages: 0,
      itemWidth: 0,
      itemHeight: 0,
      navWidth: 0,
      navHeight: 0,
      maxBlocks: 0,
      blocks: undefined,
      text: undefined,
      prev: undefined,
      next: undefined,
      legendItems: this.legendItems,
      _width: 0,
      _height: 0,
      _maxWidth: 0,
      _maxHeight: 0,
    });

    navigation.totalPages = 0;
    navigation.itemWidth = navigation.itemHeight = 0;
    navigation.maxBlocks = 0;
    navigation._width = navigation._height = 0;
    navigation._maxWidth = navigation._maxHeight = 0;

    return navigation;
  }

  /**
   * Split the legend items into the rows or columns of the navigation pages.
   * @private
   */
  _computeNavigation() {
    const {ctx, options} = this;
    const {navigation: navOpts, labels: labelOpts} = options;

    if (!(navOpts && navOpts.display)) {
      this.navigation = undefined;
      return;
    }

    const navigation = this._initNavigation();
    const labelFont = toFont(labelOpts.font);
    const {boxWidth, itemHeight: lineItemHeight} = getBoxSize(labelOpts, labelFont.size);
    const font = toFont(navOpts.font);
    const padding = toPadding(navOpts.padding);
    const grid = getGridAxis(navOpts.grid);

    navigation.navHeight = Math.max(font.size, navOpts.arrowSize) + padding.height;

    ctx.save();
    ctx.font = labelFont.string;

    // Find the widest item to keep all items the same width
    if (grid.x) {
      navigation.itemWidth = this.legendItems.reduce((max, legendItem) => Math.max(max, boxWidth + (labelFont.size / 2) + calculateTextWidth(legendItem, ctx)), 0);
    }

    // Find the tallest item to keep all items the same height
    if (grid.y) {
      navigation.itemHeight = this.legendItems.reduce((max, legendItem) => Math.max(max, calculateItemHeight(lineItemHeight, legendItem, labelFont.lineHeight)), 0);
    }

    const titleHeight = this._computeTitleHeight();

    if (this.isHorizontal()) {
      this._computeHorizontalNavigation(titleHeight, lineItemHeight, boxWidth, labelFont);
    } else {
      this._computeVerticalNavigation(titleHeight, lineItemHeight, boxWidth, labelFont);
    }

    ctx.restore();

    for (const block of navigation.blocks) {
      navigation._maxWidth = Math.max(navigation._maxWidth, block.width);
      navigation._maxHeight = Math.max(navigation._maxHeight, block.height);
    }
  }

  /**
   * Split the items of a horizontal legend into rows, and the rows into pages.
   * @private
   */
  _computeHorizontalNavigation(titleHeight: number, lineItemHeight: number, boxWidth: number, labelFont: LegendFont) {
    const {labels: labelOpts, navigation: navOpts, maxHeight = this.maxHeight} = this.options;
    const navigation = this.navigation;
    const {navHeight} = navigation;

    const widthLimit = this.maxWidth - labelOpts.padding;
    const rows: LegendNavigationBlock[] = navigation.blocks = [{start: 0, end: 0, height: 0, width: 0, bottom: 0}];
    let maxItemHeight = 0;

    this.legendItems.forEach((legendItem, i) => {
      const {itemWidth, itemHeight} = this._getLegendItemSize(legendItem, boxWidth, lineItemHeight, labelFont);
      let row = rows[rows.length - 1];

      if (row.width + itemWidth + labelOpts.padding > widthLimit) {
        rows.push(row = {start: i, end: i, height: 0, width: 0, bottom: 0});
      }

      row.end = i + 1;
      row.width += itemWidth + labelOpts.padding;
      row.height = Math.max(row.height, itemHeight + labelOpts.padding);
      row.bottom = (rows.length > 1 ? rows[rows.length - 2].bottom : 0) + row.height;
      maxItemHeight = Math.max(maxItemHeight, row.height);
    });

    const totalRows = rows.length;
    const maxRows = navigation.maxBlocks = Math.min(
      totalRows,
      navOpts.maxRows || Infinity,
      maxHeight ? Math.floor((maxHeight - navHeight - labelOpts.padding) / (maxItemHeight + labelOpts.padding)) || 1 : Infinity
    );

    navigation.totalPages = Math.ceil(totalRows / maxRows);

    // Find the minimum height required to fit any page
    let height = 0;
    for (let i = 0; i < rows.length; i += maxRows) {
      const top = i > 0 ? rows[i - 1].bottom : 0;
      const bottom = rows[Math.min(i + maxRows - 1, rows.length - 1)].bottom;
      height = Math.max(height, bottom - top);
    }

    navigation._height = titleHeight + labelOpts.padding + height + navHeight + 10;
  }

  /**
   * Split the items of a vertical legend into columns, and the columns into pages.
   * @private
   */
  _computeVerticalNavigation(titleHeight: number, lineItemHeight: number, boxWidth: number, labelFont: LegendFont) {
    const {labels: labelOpts, navigation: navOpts, maxWidth = this.maxWidth} = this.options;
    const navigation = this.navigation;
    const {navHeight} = navigation;

    const heightLimit = this.maxHeight - titleHeight - navHeight - labelOpts.padding;
    const columns: LegendNavigationBlock[] = navigation.blocks = [{start: 0, end: 0, height: 0, width: 0, right: 0}];
    let maxItemWidth = 0;

    this.legendItems.forEach((legendItem, i) => {
      const {itemWidth, itemHeight} = this._getLegendItemSize(legendItem, boxWidth, lineItemHeight, labelFont);
      let col = columns[columns.length - 1];

      if (col.height + itemHeight + labelOpts.padding > heightLimit) {
        columns.push(col = {start: i, end: i, height: 0, width: 0, right: 0});
      }

      col.end = i + 1;
      col.height += itemHeight + labelOpts.padding;
      col.width = Math.max(col.width, itemWidth + labelOpts.padding);
      col.right = (columns.length > 1 ? columns[columns.length - 2].right : 0) + col.width;
      maxItemWidth = Math.max(maxItemWidth, col.width);
    });

    const totalCols = columns.length;
    const maxCols = navigation.maxBlocks = Math.min(
      totalCols,
      navOpts.maxCols || Infinity,
      maxWidth ? Math.floor((maxWidth - labelOpts.padding) / (maxItemWidth + labelOpts.padding)) || 1 : Infinity,
    );

    navigation.totalPages = Math.ceil(totalCols / maxCols);

    // Find the minimum width required to fit any page
    let width = 0;
    for (let i = 0; i < columns.length; i += maxCols) {
      const left = i > 0 ? columns[i - 1].right : 0;
      const right = columns[Math.min(i + maxCols - 1, columns.length - 1)].right;
      width = Math.max(width, right - left);
    }

    navigation._width = Math.max(this._computeTitleWidth(), width) + 10;
  }

  /**
   * Select the legend items of the current page and place the navigation
   * buttons. The navigation is removed when there is only one page and it is
   * displayed in `auto` mode.
   */
  buildNavigation() {
    if (!this.navigation) {
      return;
    }
    const {ctx, options: {navigation: navOpts}} = this;
    const navigation = this.navigation;
    const {totalPages} = navigation;

    if (totalPages < 1 || (totalPages === 1 && navOpts.display === 'auto')) {
      this.navigation = undefined;
      return;
    }

    const font = toFont(navOpts.font);
    const page = navigation.page = Math.max(0, Math.min(totalPages - 1, navigation.page));
    const text = navigation.text = `${page + 1}/${totalPages}`;

    ctx.save();
    ctx.font = font.string;
    const textWidth = ctx.measureText(text).width;
    ctx.restore();

    this._placeNavigationControls(textWidth, font);

    const {blocks, maxBlocks} = navigation;
    const startIdx = Math.min(blocks.length - 1, page * maxBlocks);
    const endIdx = Math.min(blocks.length - 1, startIdx + (maxBlocks - 1));
    navigation.legendItems = totalPages > 1 ? this.legendItems.slice(blocks[startIdx].start, blocks[endIdx].end) : this.legendItems;
  }

  /**
   * Place the previous and next buttons, with room for the page count label between them.
   * @private
   */
  _placeNavigationControls(textWidth: number, font: LegendFont) {
    const {options: {align, rtl, navigation: navOpts, labels: labelOpts}} = this;
    const navigation = this.navigation;
    const {navHeight} = navigation;
    const {arrowSize} = navOpts;

    const padding = toPadding(navOpts.padding);
    const navWidth = navigation.navWidth = (arrowSize * 2) + padding.width + textWidth + font.size;

    let left = this.left;
    let right = this.right;

    if (this.isHorizontal()) {
      const maxWidth = navigation._maxWidth + labelOpts.padding;
      left = _alignStartEnd(align, this.left, right - maxWidth);
      right = left + maxWidth;
    }

    // Place the buttons from left to right, then mirror them for
    // right-to-left like the legend items, so that the previous button comes
    // first in the reading direction.
    const rtlHelper = getRtlAdapter(rtl, this.left, this.width);
    const prevX = _alignStartEnd(navOpts.align, left + padding.left, right - (navWidth - padding.left));
    const nextX = prevX + arrowSize + textWidth + font.size;
    const y = (this.top || 0) + this.height - navHeight + padding.top;

    navigation.prev = {x: rtlHelper.leftForLtr(rtlHelper.x(prevX), arrowSize), y, width: arrowSize, height: arrowSize};
    navigation.next = {x: rtlHelper.leftForLtr(rtlHelper.x(nextX), arrowSize), y, width: arrowSize, height: arrowSize};
  }

  /**
   * The size of an item's hit box, and the size the item takes in the layout,
   * which is larger when the navigation grid aligns the items.
   * @private
   */
  _getLegendItemSize(legendItem: LegendItem, boxWidth: number, lineItemHeight: number, labelFont: LegendFont) {
    const hitboxWidth = boxWidth + (labelFont.size / 2) + calculateTextWidth(legendItem, this.ctx);
    const hitboxHeight = calculateItemHeight(lineItemHeight, legendItem, labelFont.lineHeight);
    const navigation = this.navigation;

    return {
      hitboxWidth,
      hitboxHeight,
      itemWidth: (navigation && navigation.itemWidth) || hitboxWidth,
      itemHeight: (navigation && navigation.itemHeight) || hitboxHeight
    };
  }

  /**
   * The legend items that are laid out and drawn: the items of the current
   * navigation page, or else all of them.
   * @private
   */
  _getVisibleLegendItems() {
    return this.navigation ? this.navigation.legendItems : this.legendItems;
  }

  fit() {
    const {options, ctx} = this;

    // The legend may not be displayed for a variety of reasons including
    // the fact that the defaults got set to `false`.
    // When the legend is not displayed, there are no guarantees that the options
    // are correctly formatted so we need to bail out as early as possible.
    if (!options.display) {
      this.width = this.height = 0;
      return;
    }

    const labelOpts = options.labels;
    const font = toFont(labelOpts.font);
    const titleHeight = this._computeTitleHeight();
    const layout: LegendLabelLayout = this._labelLayout = {
      font,
      ...getBoxSize(labelOpts, font.size),
      usePointStyle: labelOpts.usePointStyle,
      pointStyleWidth: labelOpts.pointStyleWidth
    };

    const isHorizontal = this.isHorizontal();
    let width: number, height: number;

    ctx.font = font.string;

    if (isHorizontal) {
      width = this.maxWidth; // fill all the width
      height = this._fitRows(titleHeight, layout) + 10;

      if (this.navigation) {
        height = this.navigation._height;
      }
    } else {
      height = this.maxHeight; // fill all the height
      width = Math.max(this._fitCols(titleHeight, layout), this._computeTitleWidth()) + 10;

      if (this.navigation) {
        width = this.navigation._width;
      }
    }

    const maxWidth = isHorizontal ? this.maxWidth : (options.maxWidth || this.maxWidth);
    const maxHeight = isHorizontal ? (options.maxHeight || this.maxHeight) : this.maxHeight;
    this.width = Math.min(width, maxWidth);
    this.height = Math.min(height, maxHeight);
  }

  /**
   * @private
   */
  _fitRows(titleHeight: number, layout: LegendLabelLayout) {
    const {ctx, maxWidth, navigation, options: {labels: {padding}}} = this;
    const legendItems = this._getVisibleLegendItems();
    const {font, boxWidth, itemHeight: lineItemHeight} = layout;
    const fontSize = font.size;
    const hitboxes: LegendHitBox[] = this.legendHitBoxes = [];
    // Width of each line of legend boxes. Labels wrap onto multiple lines when there are too many to fit on one
    const lineWidths = this.lineWidths = [0];
    // The navigation grid gives every item the size of the largest one.
    const gridWidth = navigation ? navigation.itemWidth : 0;
    const gridHeight = navigation ? navigation.itemHeight : 0;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // A row is as tall as its tallest item; its items keep their own height.
    let row = 0;
    let top = 0;
    let rowHeight = 0;
    // A loop, not forEach: the row height changes with every item, and a
    // closure would keep it as an allocated number.
    for (let i = 0; i < legendItems.length; i++) {
      const legendItem = legendItems[i];
      // A one-line label is measured here: the helpers cost time and an allocation per item.
      const multiLine = isArray(legendItem.text);
      const textWidth = multiLine ? calculateTextWidth(legendItem, ctx) : ctx.measureText(legendItem.text as string).width;
      const itemWidth = boxWidth + (fontSize / 2) + textWidth;
      const itemHeight = multiLine ? calculateItemHeight(lineItemHeight, legendItem, font.lineHeight) : lineItemHeight;
      const cellWidth = gridWidth || itemWidth;
      const cellHeight = gridHeight || itemHeight;

      if (i > 0 && lineWidths[lineWidths.length - 1] + cellWidth + 2 * padding > maxWidth) {
        lineWidths.push(0);
        top += rowHeight + padding;
        rowHeight = 0;
        row++;
      }
      rowHeight = Math.max(rowHeight, cellHeight);

      // adjustHitBoxes() writes the positions; they start at 0 so that every hit box has one shape.
      hitboxes[i] = {
        left: 0, top, row, width: itemWidth, height: itemHeight,
        _cellWidth: cellWidth, _cellHeight: cellHeight,
        _text: {width: textWidth, x: 0, y: 0, align: 'left'},
        _symbol: {x: 0, y: 0}
      };

      lineWidths[lineWidths.length - 1] += cellWidth + padding;
    }

    return titleHeight + (legendItems.length ? top + rowHeight + padding : 0);
  }

  /**
   * @private
   */
  _fitCols(titleHeight: number, layout: LegendLabelLayout) {
    const {font, boxWidth, itemHeight: lineItemHeight} = layout;
    const {ctx, maxHeight, navigation, options: {labels: {padding}}} = this;
    const hitboxes: LegendHitBox[] = this.legendHitBoxes = [];
    const columnSizes: LegendColumnSize[] = this.columnSizes = [];
    const heightLimit = maxHeight - titleHeight - (navigation ? navigation.navHeight : 0);
    // The navigation grid gives every item the size of the largest one.
    const gridWidth = navigation ? navigation.itemWidth : 0;
    const gridHeight = navigation ? navigation.itemHeight : 0;

    let totalWidth = padding;
    let currentColWidth = 0;
    let currentColHeight = 0;

    let left = 0;
    let col = 0;

    this._getVisibleLegendItems().forEach((legendItem, i) => {
      const textWidth = calculateTextWidth(legendItem, ctx);
      const itemWidth = boxWidth + (font.size / 2) + textWidth;
      const itemHeight = calculateItemHeight(lineItemHeight, legendItem, font.lineHeight);
      const cellWidth = gridWidth || itemWidth;
      const cellHeight = gridHeight || itemHeight;

      // If too tall, go to new column
      if (i > 0 && currentColHeight + cellHeight + 2 * padding > heightLimit) {
        totalWidth += currentColWidth + padding;
        columnSizes.push({width: currentColWidth, height: currentColHeight}); // previous column size
        left += currentColWidth + padding;
        col++;
        currentColWidth = currentColHeight = 0;
      }

      // Store the hitbox width and height here. adjustHitBoxes() writes the final position.
      hitboxes[i] = {
        left, top: currentColHeight, col, width: itemWidth, height: itemHeight,
        _cellWidth: cellWidth, _cellHeight: cellHeight,
        _text: {width: textWidth, x: 0, y: 0, align: 'left'},
        _symbol: {x: 0, y: 0}
      };

      // Get max width
      currentColWidth = Math.max(currentColWidth, cellWidth);
      currentColHeight += cellHeight + padding;
    });

    totalWidth += currentColWidth;
    columnSizes.push({width: currentColWidth, height: currentColHeight}); // previous column size

    return totalWidth;
  }

  adjustHitBoxes() {
    if (!this.options.display) {
      return;
    }
    const titleHeight = this._computeTitleHeight();
    const {legendHitBoxes: hitboxes, options: {align, rtl, labels: {padding, textAlign: labelAlign}}} = this;
    const legendItems = this._getVisibleLegendItems();
    const rtlHelper = getRtlAdapter(rtl, this.left, this.width);
    const placement: ItemPlacement = {layout: this._labelLayout, rtlHelper, rtl};
    if (this.isHorizontal()) {
      let row = 0;
      let left = _alignStartEnd(align, this.left + padding, this.right - this.lineWidths[row]);
      for (let i = 0; i < hitboxes.length; i++) {
        const hitbox = hitboxes[i];
        if (row !== hitbox.row) {
          row = hitbox.row;
          left = _alignStartEnd(align, this.left + padding, this.right - this.lineWidths[row]);
        }
        hitbox.top += this.top + titleHeight + padding;
        const textAlign = applyItemTextAlign(legendItems[i], labelAlign);
        const right = left + hitbox._cellWidth;
        placeItem(placement, hitbox, textAlign, left, right);
        if (hitbox._cellWidth !== hitbox.width) {
          // The navigation grid widened the item, so the text may have moved.
          coverAlignedText(placement, hitbox, textAlign, left, right);
        } else {
          hitbox.left = rtlHelper.leftForLtr(rtlHelper.x(left), hitbox.width);
        }
        left += hitbox._cellWidth + padding;
      }
    } else {
      const bottom = this.bottom - (this.navigation ? this.navigation.navHeight : 0);
      let col = 0;
      let top = _alignStartEnd(align, this.top + titleHeight + padding, bottom - this.columnSizes[col].height);
      for (let i = 0; i < hitboxes.length; i++) {
        const hitbox = hitboxes[i];
        if (hitbox.col !== col) {
          col = hitbox.col;
          top = _alignStartEnd(align, this.top + titleHeight + padding, bottom - this.columnSizes[col].height);
        }
        hitbox.top = top;
        // The left edge from fit(), before the aligned text moves the hit box.
        const x = hitbox.left + this.left + padding;
        const right = this._columnRight(x, col);
        const textAlign = applyItemTextAlign(legendItems[i], labelAlign);
        placeItem(placement, hitbox, textAlign, x, right);
        coverAlignedText(placement, hitbox, textAlign, x, right);
        top += hitbox._cellHeight + padding;
      }
    }
  }

  /**
   * End of a vertical legend column's text area: the next column's left edge
   * minus padding, or the legend's right edge for the last column.
   * @param x - the left edge of the column
   * @param col - the index of the column
   * @private
   */
  _columnRight(x: number, col: number) {
    const {columnSizes} = this;
    return col < columnSizes.length - 1 ? x + columnSizes[col].width : this.right;
  }

  isHorizontal() {
    return this.options.position === 'top' || this.options.position === 'bottom';
  }

  draw() {
    if (this.options.display) {
      const ctx = this.ctx;
      clipArea(ctx, this);

      this._draw();

      unclipArea(ctx);
    }
  }

  /**
   * @private
   */
  _draw() {
    const {options: opts, ctx, legendHitBoxes: hitboxes} = this;
    const {font: labelFont, boxWidth, boxHeight, usePointStyle, pointStyleWidth} = this._labelLayout;
    const defaultColor = defaults.color;
    const rtlHelper = getRtlAdapter(opts.rtl, this.left, this.width);

    this.drawTitle();

    // Canvas setup
    ctx.textAlign = rtlHelper.textAlign('left');
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 0.5;
    ctx.font = labelFont.string;

    // x and y are the center of a point style, else the box's top left corner.
    const drawLegendBox = function(x: number, y: number, legendItem: LegendItem) {
      if (isNaN(boxWidth) || boxWidth <= 0 || isNaN(boxHeight) || boxHeight < 0) {
        return;
      }

      // Set the ctx for the box
      ctx.save();

      const lineWidth = valueOrDefault(legendItem.lineWidth, 1);
      ctx.fillStyle = valueOrDefault(legendItem.fillStyle, defaultColor);
      ctx.lineCap = valueOrDefault(legendItem.lineCap, 'butt');
      ctx.lineDashOffset = valueOrDefault(legendItem.lineDashOffset, 0);
      ctx.lineJoin = valueOrDefault(legendItem.lineJoin, 'miter');
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = valueOrDefault(legendItem.strokeStyle, defaultColor);

      ctx.setLineDash(valueOrDefault(legendItem.lineDash, []));

      if (usePointStyle) {
        const drawOptions = {
          radius: boxHeight * Math.SQRT2 / 2,
          pointStyle: legendItem.pointStyle,
          rotation: legendItem.rotation,
          borderWidth: lineWidth
        };

        // Draw pointStyle as legend symbol
        drawPointLegend(ctx, drawOptions, x, y, pointStyleWidth && boxWidth);
      } else {
        // Draw box as legend symbol
        const borderRadius = toTRBLCorners(legendItem.borderRadius);

        ctx.beginPath();

        if (Object.values(borderRadius).some(v => v !== 0)) {
          addRoundedRectPath(ctx, {
            x,
            y,
            w: boxWidth,
            h: boxHeight,
            radius: borderRadius,
          });
        } else {
          ctx.rect(x, y, boxWidth, boxHeight);
        }

        ctx.fill();
        if (lineWidth !== 0) {
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    overrideTextDirection(this.ctx, opts.textDirection);

    this._getVisibleLegendItems().forEach((legendItem, i) => {
      // Draw each item where adjustHitBoxes() placed it. An item without a
      // hit box was added after fit(), so there is no room for it.
      const hitbox = hitboxes[i];
      if (!hitbox) {
        return;
      }
      const {_symbol: symbol, _text: text} = hitbox;

      ctx.strokeStyle = legendItem.fontColor; // for strikethrough effect
      ctx.fillStyle = legendItem.fontColor; // render in correct colour

      drawLegendBox(symbol.x, symbol.y, legendItem);

      // Fill the actual label
      renderText(ctx, legendItem.text, text.x, text.y, labelFont, {
        strikethrough: legendItem.hidden,
        textAlign: text.align
      });
    });

    restoreTextDirection(this.ctx);

    this._drawNavigation();
  }

  /**
   * Draw the previous and next arrows and the page count label.
   * @private
   */
  _drawNavigation() {
    if (!this.navigation) {
      return;
    }
    const {ctx, options: {navigation: navOpts}} = this;
    const {page, totalPages, maxBlocks, prev, next, text} = this.navigation;

    if (totalPages <= 1 && navOpts.display === 'auto') {
      return;
    }

    const {arrowSize} = navOpts;
    const font = toFont(navOpts.font);
    const isHorizontal = this.isHorizontal();

    ctx.save();

    const drawArrow = (x: number, y: number, rotation: number, color: CanvasRenderingContext2D['fillStyle']) => {
      const [a, b, c] = getNavArrow(x, y, arrowSize, rotation);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.fill();
    };

    // The arrows point in the direction the pages move. When they point
    // sideways, right-to-left turns them around with the mirrored buttons.
    const sideways = (isHorizontal && maxBlocks === 1) || (!isHorizontal && maxBlocks > 1);
    const rotation = sideways ? (this.options.rtl ? 270 : 90) : 0;
    const hasPrev = page > 0;
    const hasNext = page < totalPages - 1;
    const colors = [navOpts.inactiveColor, navOpts.activeColor];
    drawArrow(prev.x + (arrowSize / 2), prev.y + (arrowSize / 2), 180 + rotation, colors[+hasPrev]);
    drawArrow(next.x + (arrowSize / 2), next.y + (arrowSize / 2), rotation, colors[+hasNext]);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = navOpts.color;
    ctx.fillStyle = navOpts.color;
    ctx.font = font.string;

    // The page count sits between the buttons: after the left one, which is
    // the previous button, or the next one when mirrored for right-to-left.
    const textX = Math.min(prev.x, next.x) + arrowSize + (font.size / 2);
    renderText(ctx, text, textX, prev.y + (arrowSize / 2), font);
    ctx.restore();
  }

  /**
   * @protected
   */
  drawTitle() {
    const opts = this.options;
    const titleOpts = opts.title;
    const titleFont = toFont(titleOpts.font);
    const titlePadding = toPadding(titleOpts.padding);

    if (!titleOpts.display) {
      return;
    }

    const rtlHelper = getRtlAdapter(opts.rtl, this.left, this.width);
    const ctx = this.ctx;
    const position = titleOpts.position;
    const halfFontSize = titleFont.size / 2;
    const topPaddingPlusHalfFontSize = titlePadding.top + halfFontSize;
    let y: number;

    // These defaults are used when the legend is vertical.
    // When horizontal, they are computed below.
    let left = this.left;
    let maxWidth = this.width;

    const navigation = this.navigation;

    if (this.isHorizontal()) {
      // Move left / right so that the title is above the legend lines, or
      // above the widest row of the navigation pages
      maxWidth = navigation ? navigation._maxWidth + opts.labels.padding : Math.max(...this.lineWidths);
      y = this.top + topPaddingPlusHalfFontSize;
      left = _alignStartEnd(opts.align, left, this.right - maxWidth);
    } else {
      // Move down so that the title is above the legend stack in every alignment
      const maxHeight = navigation
        ? navigation._maxHeight + navigation.navHeight
        : this.columnSizes.reduce((acc, size) => Math.max(acc, size.height), 0);
      y = topPaddingPlusHalfFontSize + _alignStartEnd(opts.align, this.top, this.bottom - maxHeight - opts.labels.padding - this._computeTitleHeight());
    }

    // Now that we know the left edge of the inner legend box, compute the correct
    // X coordinate from the title alignment, accounting for horizontal padding
    const x = _alignStartEnd(position, left + titlePadding.left, left + maxWidth - titlePadding.right);

    // Canvas setup
    ctx.textAlign = rtlHelper.textAlign(_toLeftRightCenter(position));
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = titleOpts.color;
    ctx.fillStyle = titleOpts.color;
    ctx.font = titleFont.string;

    renderText(ctx, titleOpts.text, x, y, titleFont);
  }

  /**
   * @private
   */
  _computeTitleHeight() {
    const titleOpts = this.options.title;
    if (!titleOpts.display) {
      return 0;
    }
    const titleFont = toFont(titleOpts.font);
    const titlePadding = toPadding(titleOpts.padding);
    // A title given as an array has one line per element.
    const lines = isArray(titleOpts.text) ? titleOpts.text.length : 1;
    return titleFont.lineHeight * lines + titlePadding.height;
  }

  /**
   * @private
   */
  _computeTitleWidth() {
    const {ctx, options: {title}} = this;
    if (!title.display) {
      return 0;
    }
    ctx.save();
    ctx.font = toFont(title.font).string;
    const lines: string[] = isArray(title.text) ? title.text : [title.text];
    let width = 0;
    for (const line of lines) {
      width = Math.max(width, ctx.measureText(line).width);
    }
    ctx.restore();
    return width + toPadding(title.padding).width;
  }

  /**
   * @private
   */
  _getLegendItemAt(x: number, y: number): LegendItem | null {
    let i: number, hitBox: LegendHitBox, lh: LegendHitBox[];

    if (_isBetween(x, this.left, this.right)
      && _isBetween(y, this.top, this.bottom)) {
      // See if we are touching one of the dataset boxes
      lh = this.legendHitBoxes;
      const legendItems = this._getVisibleLegendItems();
      for (i = 0; i < lh.length; ++i) {
        hitBox = lh[i];

        if (_isBetween(x, hitBox.left, hitBox.left + hitBox.width)
          && _isBetween(y, hitBox.top, hitBox.top + hitBox.height)) {
          // Touching an element
          return legendItems[i];
        }
      }
    }

    return null;
  }

  /**
   * The direction of the navigation button at a point: -1 for the previous
   * page, 1 for the next page, or 0 when there is no button there.
   * @private
   */
  _getNavigationDirAt(x: number, y: number) {
    if (!(this.navigation && this.navigation.prev && this.navigation.next)) {
      return 0;
    }
    const {prev, next} = this.navigation;
    const {arrowSize} = this.options.navigation;
    // Add a padding to the clickable area (30% of the arrow size), and half
    // of it on the side of the page count label
    const padding = arrowSize * 0.3;
    // The previous button is on the left, or on the right when mirrored for right-to-left.
    const prevOnLeft = prev.x <= next.x;
    const isOnButton = (button: LegendNavigationButton, labelOnRight: boolean) =>
      _isBetween(x, button.x - (labelOnRight ? padding : padding / 2), button.x + arrowSize + (labelOnRight ? padding / 2 : padding))
      && _isBetween(y, button.y - padding, button.y + arrowSize + padding);

    if (isOnButton(prev, prevOnLeft)) {
      return -1;
    }
    if (isOnButton(next, !prevOnLeft)) {
      return 1;
    }

    return 0;
  }

  /**
   * Move to the previous or next page when a navigation button is clicked.
   * @private
   */
  _handleNavigationEvent(e: ChartEvent) {
    const navigation = this.navigation;
    if (!navigation || navigation.totalPages < 2) {
      return;
    }
    // One press moves one page, as for the legend's onClick.
    const events = this.options.events || this.chart.options.events;
    if (e.type === 'contextmenu' || !_isClickEvent(e, events)) {
      return;
    }

    const dir = this._getNavigationDirAt(e.x, e.y);
    if (!dir) {
      return;
    }

    const {page, totalPages} = navigation;
    const newPage = navigation.page = Math.max(0, Math.min(totalPages - 1, page + dir));

    if (newPage !== page) {
      this.buildNavigation();
      this.fit();
      this.adjustHitBoxes();
      this.chart.render();
    }
  }

  /**
   * Handle an event
   * @param e - The event to handle
   */
  handleEvent(e: ChartEvent) {
    this._handleNavigationEvent(e);

    const opts = this.options;
    if (!isListened(e, opts, this.chart)) {
      return;
    }

    // Chart event already has relative position in it
    const hoveredItem = e.type === 'mouseout' ? null : this._getLegendItemAt(e.x, e.y);

    if (e.type === 'mousemove' || e.type === 'mouseout') {
      const previous = this._hoveredItem;
      const sameItem = itemsEqual(previous, hoveredItem);
      if (previous && !sameItem) {
        call(opts.onLeave, [e, previous, this], this);
      }

      this._hoveredItem = hoveredItem;

      if (hoveredItem && !sameItem) {
        call(opts.onHover, [e, hoveredItem, this], this);
      }
    } else if (hoveredItem) {
      call(opts.onClick, [e, hoveredItem, this], this);
    }
  }
}

/**
 * Width of an item's label: its widest line.
 */
function calculateTextWidth(legendItem: LegendItem, ctx: CanvasRenderingContext2D) {
  const legendItemText = legendItem.text;
  if (!isArray<string>(legendItemText)) {
    return ctx.measureText(legendItemText).width;
  }
  let width = 0;
  for (const line of legendItemText) {
    width = Math.max(width, ctx.measureText(line).width);
  }
  return width;
}

/**
 * Height of an item: the larger of its symbol and its label, which is one line
 * for anything but an array, and one line per element for an array.
 * @param _itemHeight - the height of a one-line item, which covers the symbol
 */
function calculateItemHeight(_itemHeight: number, legendItem: LegendItem, fontLineHeight: number) {
  const text = legendItem.text;
  return isArray(text) ? Math.max(_itemHeight, fontLineHeight * text.length) : _itemHeight;
}

/**
 * The corners of a navigation arrow, a triangle centered on (cx, cy) that
 * points down, turned by `rotation` degrees counterclockwise.
 */
function getNavArrow(cx: number, cy: number, size: number, rotation = 0) {
  const half = size / 2;
  const points = [
    {x: cx, y: cy + half},
    {x: cx - half, y: cy - half},
    {x: cx + half, y: cy - half}
  ];

  const radians = (Math.PI / 180) * rotation;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  for (const point of points) {
    const dx = point.x - cx;
    const dy = point.y - cy;
    point.x = (cos * dx) + (sin * dy) + cx;
    point.y = (cos * dy) - (sin * dx) + cy;
  }

  return points;
}

/**
 * Which axes the navigation grid aligns the legend items on.
 */
function getGridAxis(grid: LegendOpts['navigation']['grid']) {
  if (typeof grid === 'boolean') {
    return {x: grid, y: grid};
  }
  return {x: !!(grid && grid.x), y: !!(grid && grid.y)};
}

function isListened(e: ChartEvent, opts: LegendOpts, chart: Chart) {
  const type = e.type;
  if ((type === 'mousemove' || type === 'mouseout') && (opts.onHover || opts.onLeave)) {
    return true;
  }
  // A right-click does not run the legend's onClick. The legend listens to its
  // own events, or else the chart's, as in the chart's plugin event filter.
  const events = opts.events || chart.options.events;
  return Boolean(opts.onClick) && type !== 'contextmenu' && _isClickEvent(e, events);
}

export default {
  id: 'legend',

  /**
   * For tests
   * @private
   */
  _element: Legend,

  start(chart, _args, options) {
    const legend = chart.legend = new Legend({ctx: chart.ctx, options, chart});
    layouts.configure(chart, legend, options);
    layouts.addBox(chart, legend);
  },

  stop(chart) {
    layouts.removeBox(chart, chart.legend);
    delete chart.legend;
  },

  // During the beforeUpdate step, the layout configuration needs to run
  // This ensures that if the legend position changes (via an option update)
  // the layout system respects the change. See https://github.com/chartjs/Chart.js/issues/7527
  beforeUpdate(chart, _args, options) {
    const legend = chart.legend;
    layouts.configure(chart, legend, options);
    legend.options = options;
  },

  // The labels need to be built after datasets are updated to ensure that colors
  // and other styling are correct. See https://github.com/chartjs/Chart.js/issues/6968
  afterUpdate(chart) {
    const legend = chart.legend;
    legend.buildLabels();
    legend.buildNavigation();
    legend.adjustHitBoxes();
  },


  afterEvent(chart, args) {
    if (!args.replay) {
      chart.legend.handleEvent(args.event);
    }
  },

  defaults: {
    display: true,
    position: 'top',
    align: 'center',
    fullSize: true,
    reverse: false,
    weight: 1000,

    // a callback that will handle
    onClick(_e, legendItem, legend) {
      const index = legendItem.datasetIndex;
      const ci = legend.chart;
      if (ci.isDatasetVisible(index)) {
        ci.hide(index);
        legendItem.hidden = true;
      } else {
        ci.show(index);
        legendItem.hidden = false;
      }
    },

    onHover: null,
    onLeave: null,

    navigation: {
      color: (ctx) => ctx.chart.options.color,
      display: false,
      arrowSize: 12,
      maxCols: 1,
      maxRows: 3,
      padding: {
        x: 10,
        y: 10,
        top: 0
      },
      align: 'start',
      grid: true,
      activeColor: (ctx) => ctx.chart.options.color,
      inactiveColor: (ctx) => new Color(ctx.chart.options.plugins.legend.navigation.activeColor).alpha(0.4).rgbString(),
      font: {
        weight: 'bold',
        size: 14
      }
    },

    labels: {
      color: (ctx) => ctx.chart.options.color,
      boxWidth: 40,
      padding: 10,
      // Generates labels shown in the legend
      // Valid properties to return:
      // text : text to display
      // fillStyle : fill of coloured box
      // strokeStyle: stroke of coloured box
      // hidden : if this legend item refers to a hidden item
      // lineCap : cap style for line
      // lineDash
      // lineDashOffset :
      // lineJoin :
      // lineWidth :
      generateLabels(chart) {
        const datasets = chart.data.datasets;
        const {labels: {usePointStyle, pointStyle, textAlign, color, useBorderRadius, borderRadius}} = chart.legend.options;

        return chart._getSortedDatasetMetas().map((meta) => {
          const style = meta.controller.getStyle(usePointStyle ? 0 : undefined);
          const borderWidth = toPadding(style.borderWidth);
          const itemPointStyle = pointStyle || style.pointStyle;
          // a line symbol stands for the dataset line but the point scope has no dash
          // on it so read that off the dataset element instead, markers stay solid
          const dashStyle = usePointStyle && itemPointStyle === 'line'
            ? meta.controller.getStyle(undefined)
            : style;

          return {
            text: datasets[meta.index].label,
            fillStyle: style.backgroundColor,
            fontColor: color,
            hidden: !meta.visible,
            lineCap: style.borderCapStyle,
            lineDash: dashStyle.borderDash,
            lineDashOffset: dashStyle.borderDashOffset,
            lineJoin: style.borderJoinStyle,
            lineWidth: (borderWidth.width + borderWidth.height) / 4,
            strokeStyle: style.borderColor,
            pointStyle: itemPointStyle,
            rotation: style.rotation,
            textAlign: textAlign || style.textAlign,
            borderRadius: useBorderRadius && (borderRadius || style.borderRadius),

            // Below is extra data used for toggling the datasets
            datasetIndex: meta.index
          };
        }, this);
      }
    },

    title: {
      color: (ctx) => ctx.chart.options.color,
      display: false,
      position: 'center',
      text: '',
    }
  },

  descriptors: {
    _scriptable: (name) => !name.startsWith('on'),
    labels: {
      _scriptable: (name) => !['generateLabels', 'filter', 'sort'].includes(name),
    }
  },
};
