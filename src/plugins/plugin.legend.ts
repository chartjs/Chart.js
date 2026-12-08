import defaults from '../core/core.defaults.js';
import Element from '../core/core.element.js';
import layouts from '../core/core.layouts.js';
import {addRoundedRectPath, drawPointLegend, renderText} from '../helpers/helpers.canvas.js';
import {
  _isBetween,
  _isClickEvent,
  _limitValue,
  callback as call,
  clipArea,
  getRtlAdapter,
  isArray,
  overrideTextDirection,
  restoreTextDirection,
  toFont,
  toPadding,
  toRadians,
  unclipArea,
  valueOrDefault,
} from '../helpers/index.js';
import {_alignStartEnd, _textX, _toLeftRightCenter} from '../helpers/helpers.extras.js';
import {toTRBLCorners} from '../helpers/helpers.options.js';
import type {AnyObject} from '../types/basic.js';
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
  navigation: WithResolvedFont<PublicLegendOptions['navigation']>;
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
  /** The width of every item when the navigation grid aligns them, else 0. */
  cellWidth: number;
  /** The height of every item when the navigation grid aligns them, else 0. */
  cellHeight: number;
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
 * A page of the navigation: the items of a range of lines, which are the rows
 * of a horizontal legend or the columns of a vertical one.
 */
interface LegendNavigationPage {
  /** The index of the first item. */
  start: number;
  /** The index after the last item. */
  end: number;
}

/**
 * The top left corner of a navigation button, which is `arrowSize` wide and tall.
 */
interface LegendNavigationButton {
  /** The left edge, after right-to-left mirroring. */
  x: number;
  /** The top edge. */
  y: number;
}

/**
 * The state of the legend navigation, which splits the legend items into pages.
 */
interface LegendNavigationState {
  /** The index of the current page. */
  page: number;
  /** The number of pages. */
  totalPages: number;
  /** The index of the first legend item on the current page. */
  start: number;
  /** The index after the last legend item on the current page. */
  end: number;
  /** The button that moves to the previous page. */
  prev: LegendNavigationButton;
  /** The button that moves to the next page. */
  next: LegendNavigationButton;
  /**
   * The item range of every page.
   * @private
   */
  _pages: LegendNavigationPage[];
  /**
   * The largest number of lines on a page.
   * @private
   */
  _lines: number;
  /**
   * The height the controls take under the items.
   * @private
   */
  _navHeight: number;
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
/**
 * Place an item of a horizontal legend in its cell, and its hit box over it.
 * @param left - the left edge of the cell, before right-to-left mirroring
 * @returns the width of the cell: the item's, or the widest item's when the
 * navigation grid aligns the items
 */
function placeRowItem(placement: ItemPlacement, hitbox: LegendHitBox, textAlign: TextAlign, left: number) {
  const {layout: {cellWidth}, rtlHelper} = placement;
  const width = cellWidth || hitbox.width;
  placeItem(placement, hitbox, textAlign, left, left + width);
  if (cellWidth) {
    // The text may have moved in the cell the grid widened.
    coverAlignedText(placement, hitbox, textAlign, left, left + width);
  } else {
    hitbox.left = rtlHelper.leftForLtr(rtlHelper.x(left), hitbox.width);
  }
  return width;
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
  /**
   * The height of each row of a horizontal legend.
   * @private
   */
  _rowHeights: number[];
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
    this._rowHeights = undefined;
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
  }

  /**
   * Measure every label once for the navigation, and size the grid cells from
   * the largest item when the grid asks for it.
   * @returns the text width of each item
   * @private
   */
  _measureItems(layout: LegendLabelLayout) {
    const {ctx, legendItems, options: {navigation: {grid}}} = this;
    const {font, boxWidth, itemHeight: lineItemHeight} = layout;
    const axis = getGridAxis(grid);
    const textWidths = legendItems.map((legendItem) => calculateTextWidth(legendItem, ctx));

    if (axis.x) {
      layout.cellWidth = textWidths.reduce((max, textWidth) => Math.max(max, boxWidth + (font.size / 2) + textWidth), 0);
    }
    if (axis.y) {
      layout.cellHeight = legendItems.reduce((max, legendItem) => Math.max(max, calculateItemHeight(lineItemHeight, legendItem, font.lineHeight)), 0);
    }

    return textWidths;
  }

  /**
   * Cut the lines that `_fitRows()` or `_fitCols()` made into pages, and keep
   * the navigation state. The navigation is left out when there are no items,
   * or when everything fits on one page in `auto` mode. With the navigation,
   * the legend is as large as its largest page.
   * @private
   */
  _paginate(titleHeight: number, layout: LegendLabelLayout, textWidths: number[]) {
    const {options: {maxWidth, maxHeight, labels: {padding}, navigation: navOpts}} = this;
    const isHorizontal = this.isHorizontal();
    const navHeight = getNavHeight(navOpts, padding);
    const space = this._getPageSpace(titleHeight, navHeight);
    // In `auto` mode, the navigation is shown only when there are several pages.
    const minPages = navOpts.display === 'auto' ? 2 : 1;

    let paging = this._getPages(space);

    // The controls sit under the columns of a vertical legend. In `auto` mode,
    // fit() left them out, so the columns are fitted again when they are shown.
    if (!isHorizontal && minPages > 1 && paging.pages.length > 1) {
      this._fitCols(titleHeight, layout, this.height - navHeight, textWidths);
      paging = this._getPages(space);
    }

    const {pages, lines, size} = paging;
    if (pages.length < minPages) {
      this.navigation = undefined;
      return;
    }

    // The current page is kept, within the pages there are now.
    const page = _limitValue(this.navigation ? this.navigation.page : 0, 0, pages.length - 1);
    this.navigation = {
      page,
      totalPages: pages.length,
      start: pages[page].start,
      end: pages[page].end,
      // adjustHitBoxes() places the buttons.
      prev: {x: 0, y: 0},
      next: {x: 0, y: 0},
      _pages: pages,
      _lines: lines,
      _navHeight: navHeight
    };

    // The legend is as large as its largest page, so it keeps its size when the page changes.
    if (isHorizontal) {
      this.height = Math.min(titleHeight + padding + size + navHeight + 10, maxHeight || this.maxHeight);
    } else {
      this.width = Math.min(Math.max(this._computeTitleWidth(), size) + 10, maxWidth || this.maxWidth);
    }
  }

  /**
   * The room the lines of a page may take: the height left for the rows of a
   * horizontal legend, or the width for the columns of a vertical one.
   * @private
   */
  _getPageSpace(titleHeight: number, navHeight: number) {
    const {maxWidth, maxHeight, labels: {padding}} = this.options;
    return this.isHorizontal()
      ? (maxHeight || this.maxHeight) - titleHeight - padding - navHeight - 10
      : (maxWidth || this.maxWidth) - 10;
  }

  /**
   * Cut the lines into pages: `navigation.maxLines` lines each, or as many as
   * fit in the space, and at least one.
   * @param space - the height (horizontal) or width (vertical) the lines of a page may take
   * @returns the pages, the largest number of lines on a page, and the size of the largest page
   * @private
   */
  _getPages(space: number) {
    const {legendHitBoxes: hitboxes, options: {labels: {padding}, navigation: {maxLines}}} = this;
    const isHorizontal = this.isHorizontal();
    const lineSizes = isHorizontal ? this._rowHeights : this.columnSizes.map((column) => column.width);
    // The line of each item. Without items there is no line to page.
    const itemLines = hitboxes.map((hitbox) => (isHorizontal ? hitbox.row : hitbox.col));
    const lineCount = Math.min(lineSizes.length, itemLines.length);
    const lineLimit = maxLines || Infinity;
    const pages: LegendNavigationPage[] = [];
    let lines = 0;
    let size = 0;
    let item = 0;

    for (let line = 0; line < lineCount;) {
      const start = item;
      let pageLines = 0;
      let pageExtent = 0;
      // A page takes at least one line, then the next ones while they fit.
      do {
        pageExtent += lineSizes[line] + padding;
        pageLines++;
        line++;
      } while (line < lineCount && pageLines < lineLimit && pageExtent + lineSizes[line] + padding <= space);
      // The items are in line order, so the page's items follow those of the page before.
      while (item < itemLines.length && itemLines[item] < line) {
        item++;
      }
      pages.push({start, end: item});
      lines = Math.max(lines, pageLines);
      size = Math.max(size, pageExtent);
    }

    return {pages, lines, size};
  }

  /**
   * The range of the items that are laid out and drawn: those of the current
   * navigation page, or else all of them.
   * @private
   */
  _getPageRange(): LegendNavigationPage {
    return this.navigation || {start: 0, end: this.legendHitBoxes.length};
  }

  fit() {
    const {options, ctx} = this;

    // The legend may not be displayed for a variety of reasons including
    // the fact that the defaults got set to `false`.
    // When the legend is not displayed, there are no guarantees that the options
    // are correctly formatted so we need to bail out as early as possible.
    if (!options.display) {
      this.width = this.height = 0;
      this.navigation = undefined;
      return;
    }

    const {labels: labelOpts, navigation: navOpts} = options;
    const paged = isPaged(navOpts);
    const font = toFont(labelOpts.font);
    const titleHeight = this._computeTitleHeight();
    const layout: LegendLabelLayout = this._labelLayout = {
      font,
      ...getBoxSize(labelOpts, font.size),
      usePointStyle: labelOpts.usePointStyle,
      pointStyleWidth: labelOpts.pointStyleWidth,
      cellWidth: 0,
      cellHeight: 0
    };

    ctx.font = font.string;

    // With the navigation, the labels are measured once, before fitting: the
    // grid needs the largest item, and a vertical legend may be fitted twice.
    const textWidths = paged ? this._measureItems(layout) : undefined;

    // On the main axis, maxWidth (top, bottom) or maxHeight (left, right)
    // limits how far the items wrap; 0 or no value means no limit. On the
    // other axis, it limits the legend's size.
    if (this.isHorizontal()) {
      const limit = Math.min(this.maxWidth, options.maxWidth || Infinity);
      this.width = limit;
      this.height = Math.min(this._fitRows(titleHeight, layout, limit, textWidths) + 10, options.maxHeight || this.maxHeight);
    } else {
      const limit = Math.min(this.maxHeight, options.maxHeight || Infinity);
      this.height = limit;
      const width = Math.max(this._fitCols(titleHeight, layout, limit - getReservedNavHeight(navOpts, labelOpts.padding), textWidths), this._computeTitleWidth()) + 10;
      this.width = Math.min(width, options.maxWidth || this.maxWidth);
    }

    if (paged) {
      this._paginate(titleHeight, layout, textWidths);
    } else {
      this.navigation = undefined;
    }
  }

  /**
   * @param maxWidth - the width a row may take, its outer padding included
   * @param textWidths - the text width of each item, when they are measured beforehand
   * @private
   */
  _fitRows(titleHeight: number, layout: LegendLabelLayout, maxWidth: number, textWidths?: number[]) {
    const {ctx, legendItems, options: {labels: {padding}}} = this;
    const {font, boxWidth, itemHeight: lineItemHeight, cellWidth: gridWidth, cellHeight: gridHeight} = layout;
    const fontSize = font.size;
    const hitboxes: LegendHitBox[] = this.legendHitBoxes = [];
    // Width of each line of legend boxes. Labels wrap onto multiple lines when there are too many to fit on one
    const lineWidths = this.lineWidths = [0];
    const rowHeights = this._rowHeights = [0];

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
      const textWidth = textWidths ? textWidths[i] : multiLine ? calculateTextWidth(legendItem, ctx) : ctx.measureText(legendItem.text as string).width;
      const itemWidth = boxWidth + (fontSize / 2) + textWidth;
      const itemHeight = multiLine ? calculateItemHeight(lineItemHeight, legendItem, font.lineHeight) : lineItemHeight;
      // The navigation grid gives every item the size of the largest one.
      const cellWidth = gridWidth || itemWidth;
      const cellHeight = gridHeight || itemHeight;

      if (i > 0 && lineWidths[lineWidths.length - 1] + cellWidth + 2 * padding > maxWidth) {
        lineWidths.push(0);
        top += rowHeight + padding;
        rowHeight = 0;
        row++;
      }
      rowHeight = rowHeights[row] = Math.max(rowHeight, cellHeight);

      // adjustHitBoxes() writes the positions; they start at 0 so that every hit box has one shape.
      hitboxes[i] = {
        left: 0, top, row, width: itemWidth, height: itemHeight,
        _text: {width: textWidth, x: 0, y: 0, align: 'left'},
        _symbol: {x: 0, y: 0}
      };

      lineWidths[lineWidths.length - 1] += cellWidth + padding;
    }

    return titleHeight + (legendItems.length ? top + rowHeight + padding : 0);
  }

  /**
   * @param maxHeight - the height of the legend, title included, that a column may take with its padding
   * @param textWidths - the text width of each item, when they are measured beforehand
   * @private
   */
  _fitCols(titleHeight: number, layout: LegendLabelLayout, maxHeight: number, textWidths?: number[]) {
    const {font, boxWidth, itemHeight: lineItemHeight, cellWidth: gridWidth, cellHeight: gridHeight} = layout;
    const {ctx, options: {labels: {padding}}} = this;
    const hitboxes: LegendHitBox[] = this.legendHitBoxes = [];
    const columnSizes: LegendColumnSize[] = this.columnSizes = [];
    const heightLimit = maxHeight - titleHeight;

    let totalWidth = padding;
    let currentColWidth = 0;
    let currentColHeight = 0;

    let left = 0;
    let col = 0;

    this.legendItems.forEach((legendItem, i) => {
      const textWidth = textWidths ? textWidths[i] : calculateTextWidth(legendItem, ctx);
      const itemWidth = boxWidth + (font.size / 2) + textWidth;
      const itemHeight = calculateItemHeight(lineItemHeight, legendItem, font.lineHeight);
      // The navigation grid gives every item the size of the largest one.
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

  /**
   * Place the hit boxes of the items on the current page. The positions come
   * from the lines that fit() made, so a page can be placed again without fitting.
   */
  adjustHitBoxes() {
    if (!this.options.display) {
      return;
    }
    const titleHeight = this._computeTitleHeight();
    const {legendHitBoxes: hitboxes, legendItems, navigation, options: {align, rtl, labels: {padding, textAlign: labelAlign}}} = this;
    const rtlHelper = getRtlAdapter(rtl, this.left, this.width);
    const placement: ItemPlacement = {layout: this._labelLayout, rtlHelper, rtl};
    const {start, end} = this._getPageRange();
    if (start >= end) {
      return;
    }
    if (this.isHorizontal()) {
      let row = hitboxes[start].row;
      let top = this.top + titleHeight + padding;
      let left = _alignStartEnd(align, this.left + padding, this.right - this.lineWidths[row]);
      for (let i = start; i < end; i++) {
        const hitbox = hitboxes[i];
        if (row !== hitbox.row) {
          top += this._rowHeights[row] + padding;
          row = hitbox.row;
          left = _alignStartEnd(align, this.left + padding, this.right - this.lineWidths[row]);
        }
        hitbox.top = top;
        left += placeRowItem(placement, hitbox, applyItemTextAlign(legendItems[i], labelAlign), left) + padding;
      }
    } else {
      // The navigation grid gives every item the height of the tallest one.
      const cellHeight = this._labelLayout.cellHeight;
      const bottom = this.bottom - (navigation ? navigation._navHeight : 0);
      const lastCol = hitboxes[end - 1].col;
      let col = hitboxes[start].col;
      // The left edge of the column, before the aligned text moves the hit box.
      let x = this.left + padding;
      let top = _alignStartEnd(align, this.top + titleHeight + padding, bottom - this.columnSizes[col].height);
      for (let i = start; i < end; i++) {
        const hitbox = hitboxes[i];
        if (hitbox.col !== col) {
          x += this.columnSizes[col].width + padding;
          col = hitbox.col;
          top = _alignStartEnd(align, this.top + titleHeight + padding, bottom - this.columnSizes[col].height);
        }
        hitbox.top = top;
        const right = this._columnRight(x, col, lastCol);
        const textAlign = applyItemTextAlign(legendItems[i], labelAlign);
        placeItem(placement, hitbox, textAlign, x, right);
        coverAlignedText(placement, hitbox, textAlign, x, right);
        top += (cellHeight || hitbox.height) + padding;
      }
    }

    this._placeNavigationControls();
  }

  /**
   * End of a vertical legend column's text area: the next column's left edge
   * minus padding, or the legend's right edge for the last column.
   * @param x - the left edge of the column
   * @param col - the index of the column
   * @param lastCol - the index of the last column shown, which is the last of a navigation page
   * @private
   */
  _columnRight(x: number, col: number, lastCol = this.columnSizes.length - 1) {
    return col < lastCol ? x + this.columnSizes[col].width : this.right;
  }

  /**
   * Place the previous and next buttons, with room for the page count label between them.
   * @private
   */
  _placeNavigationControls() {
    const {ctx, options: {align, rtl, navigation: navOpts, labels: labelOpts}} = this;
    const navigation = this.navigation;
    if (!navigation) {
      return;
    }
    const {_navHeight: navHeight, page, totalPages} = navigation;
    const {arrowSize} = navOpts;
    const font = toFont(navOpts.font);

    ctx.save();
    ctx.font = font.string;
    const textWidth = ctx.measureText(getPageText(page, totalPages)).width;
    ctx.restore();

    const padding = labelOpts.padding;
    const navWidth = (arrowSize * 2) + (padding * 2) + textWidth + font.size;

    let left = this.left;
    let right = this.right;

    if (this.isHorizontal()) {
      // The controls are aligned with the widest row of all pages, so they
      // stay in place. A row wider than the legend does not move them out of it.
      const maxWidth = Math.min(Math.max(...this.lineWidths) + labelOpts.padding, this.width);
      left = _alignStartEnd(align, this.left, right - maxWidth);
      right = left + maxWidth;
    }

    // Place the buttons from left to right, then mirror them for
    // right-to-left like the legend items, so that the previous button comes
    // first in the reading direction.
    const rtlHelper = getRtlAdapter(rtl, this.left, this.width);
    const prevX = _alignStartEnd(navOpts.align, left + padding, right - (navWidth - padding));
    const nextX = prevX + arrowSize + textWidth + font.size;
    const y = (this.top || 0) + this.height - navHeight;

    navigation.prev = {x: rtlHelper.leftForLtr(rtlHelper.x(prevX), arrowSize), y};
    navigation.next = {x: rtlHelper.leftForLtr(rtlHelper.x(nextX), arrowSize), y};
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

    const {start, end} = this._getPageRange();
    for (let i = start; i < end; i++) {
      // Draw each item where adjustHitBoxes() placed it. A hit box without an
      // item lost it when the labels were built again after fit().
      const legendItem = this.legendItems[i];
      if (!legendItem) {
        break;
      }
      const {_symbol: symbol, _text: text} = hitboxes[i];

      ctx.strokeStyle = legendItem.fontColor; // for strikethrough effect
      ctx.fillStyle = legendItem.fontColor; // render in correct colour

      drawLegendBox(symbol.x, symbol.y, legendItem);

      // Fill the actual label
      renderText(ctx, legendItem.text, text.x, text.y, labelFont, {
        strikethrough: legendItem.hidden,
        textAlign: text.align
      });
    }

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
    const {ctx, options: {navigation: navOpts, labels: {color}}} = this;
    const {page, totalPages, _lines: lines, prev, next} = this.navigation;

    const {arrowSize} = navOpts;
    const font = toFont(navOpts.font);
    const isHorizontal = this.isHorizontal();

    ctx.save();

    // An arrow that leads nowhere is drawn with a lower opacity.
    const drawArrow = (x: number, y: number, rotation: number, active: boolean) => {
      const [a, b, c] = getNavArrow(x, y, arrowSize, rotation);

      ctx.globalAlpha = active ? 1 : 0.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.fill();
    };

    // The arrows point in the direction the pages move. When they point
    // sideways, right-to-left turns them around with the mirrored buttons.
    const sideways = (isHorizontal && lines === 1) || (!isHorizontal && lines > 1);
    const rotation = sideways ? (this.options.rtl ? 270 : 90) : 0;
    ctx.fillStyle = color;
    drawArrow(prev.x + (arrowSize / 2), prev.y + (arrowSize / 2), 180 + rotation, page > 0);
    drawArrow(next.x + (arrowSize / 2), next.y + (arrowSize / 2), rotation, page < totalPages - 1);

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = color;
    ctx.font = font.string;

    // The page count sits between the buttons: after the left one, which is
    // the previous button, or the next one when mirrored for right-to-left.
    const textX = Math.min(prev.x, next.x) + arrowSize + (font.size / 2);
    renderText(ctx, getPageText(page, totalPages), textX, prev.y + (arrowSize / 2), font);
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
      maxWidth = Math.max(...this.lineWidths) + (navigation ? opts.labels.padding : 0);
      y = this.top + topPaddingPlusHalfFontSize;
      left = _alignStartEnd(opts.align, left, this.right - maxWidth);
    } else {
      // Move down so that the title is above the legend stack in every alignment
      const maxHeight = this.columnSizes.reduce((acc, size) => Math.max(acc, size.height), 0) + (navigation ? navigation._navHeight : 0);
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
    const titleFont = toFont(titleOpts.font);
    const titlePadding = toPadding(titleOpts.padding);
    return titleOpts.display ? titleFont.lineHeight + titlePadding.height : 0;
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
      const {start, end} = this._getPageRange();
      for (i = start; i < end; ++i) {
        hitBox = lh[i];

        if (_isBetween(x, hitBox.left, hitBox.left + hitBox.width)
          && _isBetween(y, hitBox.top, hitBox.top + hitBox.height)) {
          // Touching an element
          return this.legendItems[i];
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
    if (!this.navigation) {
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
    const newPage = navigation.page = _limitValue(page + dir, 0, totalPages - 1);

    // The pages were cut when the legend was fitted, so the new page is only placed.
    if (newPage !== page) {
      navigation.start = navigation._pages[newPage].start;
      navigation.end = navigation._pages[newPage].end;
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
 * Whether the legend items are split into navigation pages.
 */
function isPaged(navOpts: LegendOpts['navigation'] | undefined) {
  return Boolean(navOpts && navOpts.display);
}

/**
 * The height a vertical legend keeps free under its columns when it is
 * fitted: none in `auto` mode, where the controls may stay hidden.
 */
function getReservedNavHeight(navOpts: LegendOpts['navigation'] | undefined, padding: number) {
  return isPaged(navOpts) && navOpts.display !== 'auto' ? getNavHeight(navOpts, padding) : 0;
}

/**
 * The height the navigation controls take under the legend items, with the
 * labels padding below them.
 */
function getNavHeight(navOpts: LegendOpts['navigation'], padding: number) {
  return Math.max(toFont(navOpts.font).size, navOpts.arrowSize) + padding;
}

/**
 * The page count label, such as "2/5".
 */
function getPageText(page: number, totalPages: number) {
  return `${page + 1}/${totalPages}`;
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

  const radians = toRadians(rotation);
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
      display: false,
      arrowSize: 12,
      align: 'start',
      grid: true,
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
