function getLabels(scale) {
  return scale.ticks.map(t => t.label);
}

describe('Chart.layouts', function() {
  it('should be exposed through Chart.layouts', function() {
    expect(Chart.layouts).toBeDefined();
    expect(typeof Chart.layouts).toBe('object');
    expect(Chart.layouts.addBox).toBeDefined();
    expect(Chart.layouts.removeBox).toBeDefined();
    expect(Chart.layouts.configure).toBeDefined();
    expect(Chart.layouts.update).toBeDefined();
  });

  it('should fit a simple chart with 2 scales', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [10, 5, 0, 25, 78, -10]}
        ],
        labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
      }
    }, {
      canvas: {
        height: 150,
        width: 250
      }
    });

    expect(chart.chartArea.bottom).toBeCloseToPixel(120);
    expect(chart.chartArea.left).toBeCloseToPixel(31);
    expect(chart.chartArea.right).toBeCloseToPixel(250);
    expect(chart.chartArea.top).toBeCloseToPixel(32);

    // Is xScale at the right spot
    expect(chart.scales.x.bottom).toBeCloseToPixel(150);
    expect(chart.scales.x.left).toBeCloseToPixel(31);
    expect(chart.scales.x.right).toBeCloseToPixel(250);
    expect(chart.scales.x.top).toBeCloseToPixel(120);
    expect(chart.scales.x.labelRotation).toBeCloseTo(0);

    // Is yScale at the right spot
    expect(chart.scales.y.bottom).toBeCloseToPixel(120);
    expect(chart.scales.y.left).toBeCloseToPixel(0);
    expect(chart.scales.y.right).toBeCloseToPixel(31);
    expect(chart.scales.y.top).toBeCloseToPixel(32);
    expect(chart.scales.y.labelRotation).toBeCloseTo(0);
  });

  it('should fit scales that are in the top and right positions', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [10, 5, 0, 25, 78, -10]}
        ],
        labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
      },
      options: {
        scales: {
          x: {
            type: 'category',
            position: 'top'
          },
          y: {
            type: 'linear',
            position: 'right'
          }
        }
      }
    }, {
      canvas: {
        height: 150,
        width: 250
      }
    });

    expect(chart.chartArea.bottom).toBeCloseToPixel(139);
    expect(chart.chartArea.left).toBeCloseToPixel(0);
    expect(chart.chartArea.right).toBeCloseToPixel(218);
    expect(chart.chartArea.top).toBeCloseToPixel(62);

    // Is xScale at the right spot
    expect(chart.scales.x.bottom).toBeCloseToPixel(62);
    expect(chart.scales.x.left).toBeCloseToPixel(0);
    expect(chart.scales.x.right).toBeCloseToPixel(218);
    expect(chart.scales.x.top).toBeCloseToPixel(32);
    expect(chart.scales.x.labelRotation).toBeCloseTo(0);

    // Is yScale at the right spot
    expect(chart.scales.y.bottom).toBeCloseToPixel(139);
    expect(chart.scales.y.left).toBeCloseToPixel(218);
    expect(chart.scales.y.right).toBeCloseToPixel(250);
    expect(chart.scales.y.top).toBeCloseToPixel(62);
    expect(chart.scales.y.labelRotation).toBeCloseTo(0);
  });

  it('should fit scales that overlap the chart area', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 5, 0, 25, 78, -10]
        }, {
          data: [-19, -20, 0, -99, -50, 0]
        }],
        labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
      }
    });

    expect(chart.chartArea.bottom).toBeCloseToPixel(512);
    expect(chart.chartArea.left).toBeCloseToPixel(0);
    expect(chart.chartArea.right).toBeCloseToPixel(512);
    expect(chart.chartArea.top).toBeCloseToPixel(32);

    var scale = chart.scales.r;
    expect(scale.bottom).toBeCloseToPixel(512);
    expect(scale.left).toBeCloseToPixel(0);
    expect(scale.right).toBeCloseToPixel(512);
    expect(scale.top).toBeCloseToPixel(32);
    expect(scale.width).toBeCloseToPixel(496);
    expect(scale.height).toBeCloseToPixel(464);
  });

  it('should fit multiple axes in the same position', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          yAxisID: 'y',
          data: [10, 5, 0, 25, 78, -10]
        }, {
          yAxisID: 'y2',
          data: [-19, -20, 0, -99, -50, 0]
        }],
        labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
      },
      options: {
        scales: {
          x: {
            type: 'category'
          },
          y: {
            type: 'linear'
          },
          y2: {
            type: 'linear'
          }
        }
      }
    }, {
      canvas: {
        height: 150,
        width: 250
      }
    });

    expect(chart.chartArea.bottom).toBeCloseToPixel(110);
    expect(chart.chartArea.left).toBeCloseToPixel(70);
    expect(chart.chartArea.right).toBeCloseToPixel(250);
    expect(chart.chartArea.top).toBeCloseToPixel(32);

    // Is xScale at the right spot
    expect(chart.scales.x.bottom).toBeCloseToPixel(150);
    expect(chart.scales.x.left).toBeCloseToPixel(70);
    expect(chart.scales.x.right).toBeCloseToPixel(250);
    expect(chart.scales.x.top).toBeCloseToPixel(110);
    expect(chart.scales.x.labelRotation).toBeCloseTo(40, -1);

    // Are yScales at the right spot
    expect(chart.scales.y.bottom).toBeCloseToPixel(110);
    expect(chart.scales.y.left).toBeCloseToPixel(38);
    expect(chart.scales.y.right).toBeCloseToPixel(70);
    expect(chart.scales.y.top).toBeCloseToPixel(32);
    expect(chart.scales.y.labelRotation).toBeCloseTo(0);

    expect(chart.scales.y2.bottom).toBeCloseToPixel(110);
    expect(chart.scales.y2.left).toBeCloseToPixel(0);
    expect(chart.scales.y2.right).toBeCloseToPixel(38);
    expect(chart.scales.y2.top).toBeCloseToPixel(32);
    expect(chart.scales.y2.labelRotation).toBeCloseTo(0);
  });

  it ('should fit a full width box correctly', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [10, 5, 0, 25, 78, -10]
        }, {
          xAxisID: 'x2',
          data: [-19, -20, 0, -99, -50, 0]
        }],
        labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
      },
      options: {
        scales: {
          x: {
            type: 'category',
            offset: false
          },
          x2: {
            type: 'category',
            position: 'top',
            fullSize: true,
            offset: false
          },
          y: {
            type: 'linear'
          }
        }
      }
    });

    expect(chart.chartArea.bottom).toBeCloseToPixel(484);
    expect(chart.chartArea.left).toBeCloseToPixel(39);
    expect(chart.chartArea.right).toBeCloseToPixel(496);
    expect(chart.chartArea.top).toBeCloseToPixel(62);

    // Are xScales at the right spot
    expect(chart.scales.x.bottom).toBeCloseToPixel(512);
    expect(chart.scales.x.left).toBeCloseToPixel(39);
    expect(chart.scales.x.right).toBeCloseToPixel(496);
    expect(chart.scales.x.top).toBeCloseToPixel(484);

    expect(chart.scales.x2.bottom).toBeCloseToPixel(62);
    expect(chart.scales.x2.left).toBeCloseToPixel(0);
    expect(chart.scales.x2.right).toBeCloseToPixel(512);
    expect(chart.scales.x2.top).toBeCloseToPixel(32);

    // Is yScale at the right spot
    expect(chart.scales.y.bottom).toBeCloseToPixel(484);
    expect(chart.scales.y.left).toBeCloseToPixel(0);
    expect(chart.scales.y.right).toBeCloseToPixel(39);
    expect(chart.scales.y.top).toBeCloseToPixel(62);
  });

  describe('padding settings', function() {
    it('should apply a single padding to all dimensions', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              data: [10, 5, 0, 25, 78, -10]
            }
          ],
          labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
        },
        options: {
          scales: {
            x: {
              type: 'category',
              display: false
            },
            y: {
              type: 'linear',
              display: false
            }
          },
          plugins: {
            legend: false,
            title: false
          },
          layout: {
            padding: 10
          }
        }
      }, {
        canvas: {
          height: 150,
          width: 250
        }
      });

      expect(chart.chartArea.bottom).toBeCloseToPixel(140);
      expect(chart.chartArea.left).toBeCloseToPixel(10);
      expect(chart.chartArea.right).toBeCloseToPixel(240);
      expect(chart.chartArea.top).toBeCloseToPixel(10);
    });

    it('should apply padding in all positions', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              data: [10, 5, 0, 25, 78, -10]
            }
          ],
          labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
        },
        options: {
          scales: {
            x: {
              type: 'category',
              display: false
            },
            y: {
              type: 'linear',
              display: false
            }
          },
          plugins: {
            legend: false,
            title: false
          },
          layout: {
            padding: {
              left: 5,
              right: 15,
              top: 8,
              bottom: 12
            }
          }
        }
      }, {
        canvas: {
          height: 150,
          width: 250
        }
      });

      expect(chart.chartArea.bottom).toBeCloseToPixel(138);
      expect(chart.chartArea.left).toBeCloseToPixel(5);
      expect(chart.chartArea.right).toBeCloseToPixel(235);
      expect(chart.chartArea.top).toBeCloseToPixel(8);
    });

    it('should default to 0 padding if no dimensions specified', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              data: [10, 5, 0, 25, 78, -10]
            }
          ],
          labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
        },
        options: {
          scales: {
            x: {
              type: 'category',
              display: false
            },
            y: {
              type: 'linear',
              display: false
            }
          },
          plugins: {
            legend: false,
            title: false
          },
          layout: {
            padding: {}
          }
        }
      }, {
        canvas: {
          height: 150,
          width: 250
        }
      });

      expect(chart.chartArea.bottom).toBeCloseToPixel(150);
      expect(chart.chartArea.left).toBeCloseToPixel(0);
      expect(chart.chartArea.right).toBeCloseToPixel(250);
      expect(chart.chartArea.top).toBeCloseToPixel(0);
    });
  });

  describe('ordering by weight', function() {
    it('should keep higher weights outside', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              data: [10, 5, 0, 25, 78, -10]
            }
          ],
          labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'left',
            },
            title: {
              display: true,
              position: 'bottom',
            },
          }
        },
      }, {
        canvas: {
          height: 150,
          width: 250
        }
      });

      var xAxis = chart.scales.x;
      var yAxis = chart.scales.y;
      var legend = chart.legend;
      var title = chart.titleBlock;

      expect(yAxis.left).toBe(legend.right);
      expect(xAxis.bottom).toBe(title.top);
    });

    it('should correctly set weights of scales and order them', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              data: [10, 5, 0, 25, 78, -10]
            }
          ],
          labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6']
        },
        options: {
          scales: {
            x: {
              type: 'category',
              position: 'bottom',
              display: true,
              weight: 1
            },
            x1: {
              type: 'category',
              position: 'bottom',
              display: true,
              weight: 2
            },
            x2: {
              type: 'category',
              position: 'bottom',
              display: true
            },
            x3: {
              type: 'category',
              display: true,
              position: 'top',
              weight: 1
            },
            x4: {
              type: 'category',
              display: true,
              position: 'top',
              weight: 2
            },
            y: {
              type: 'linear',
              display: true,
              weight: 1
            },
            y1: {
              type: 'linear',
              position: 'left',
              display: true,
              weight: 2
            },
            y2: {
              type: 'linear',
              position: 'left',
              display: true
            },
            y3: {
              type: 'linear',
              display: true,
              position: 'right',
              weight: 1
            },
            y4: {
              type: 'linear',
              display: true,
              position: 'right',
              weight: 2
            }
          }
        }
      }, {
        canvas: {
          height: 150,
          width: 250
        }
      });

      var xScale0 = chart.scales.x;
      var xScale1 = chart.scales.x1;
      var xScale2 = chart.scales.x2;
      var xScale3 = chart.scales.x3;
      var xScale4 = chart.scales.x4;

      var yScale0 = chart.scales.y;
      var yScale1 = chart.scales.y1;
      var yScale2 = chart.scales.y2;
      var yScale3 = chart.scales.y3;
      var yScale4 = chart.scales.y4;

      expect(xScale0.weight).toBe(1);
      expect(xScale1.weight).toBe(2);
      expect(xScale2.weight).toBe(0);

      expect(xScale3.weight).toBe(1);
      expect(xScale4.weight).toBe(2);

      expect(yScale0.weight).toBe(1);
      expect(yScale1.weight).toBe(2);
      expect(yScale2.weight).toBe(0);

      expect(yScale3.weight).toBe(1);
      expect(yScale4.weight).toBe(2);

      var isOrderCorrect = false;

      // bottom axes
      isOrderCorrect = xScale2.top < xScale0.top && xScale0.top < xScale1.top;
      expect(isOrderCorrect).toBe(true);

      // top axes
      isOrderCorrect = xScale4.top < xScale3.top;
      expect(isOrderCorrect).toBe(true);

      // left axes
      isOrderCorrect = yScale1.left < yScale0.left && yScale0.left < yScale2.left;
      expect(isOrderCorrect).toBe(true);

      // right axes
      isOrderCorrect = yScale3.left < yScale4.left;
      expect(isOrderCorrect).toBe(true);
    });
  });

  describe('box sizing', function() {
    it('should correctly compute y-axis width to fit labels', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['tick 1', 'tick 2', 'tick 3', 'tick 4', 'tick 5'],
          datasets: [{
            data: [0, 2.25, 1.5, 1.25, 2.5]
          }],
        },
        options: {
          plugins: {
            legend: false
          },
        },
      }, {
        canvas: {
          height: 256,
          width: 256
        }
      });
      var yAxis = chart.scales.y;

      // issue #4441: y-axis labels partially hidden.
      // minimum horizontal space required to fit labels
      expect(yAxis.width).toBeCloseToPixel(30);
      expect(getLabels(yAxis)).toEqual(['0', '0.5', '1.0', '1.5', '2.0', '2.5']);
    });
  });
});

describe('Chart.layouts stacked axis width', function() {
  const long = '1000 widgets/hour';

  function createChart(scales, labels = ['a', 'b']) {
    return window.acquireChart({
      type: 'line',
      data: {labels, datasets: Object.keys(scales).filter(id => id.startsWith('y')).map(yAxisID => ({data: [0, 1000], yAxisID}))},
      options: {responsive: false, animation: false, plugins: {legend: false}, scales}
    }, {canvas: {width: 400, height: 240}});
  }

  const axis = (text, options) => ({position: 'left', ticks: {callback: () => text}, ...options});
  const stacked = text => axis(text, {stack: 's'});

  it('should give a stack the width that a single axis gets', function() {
    const single = createChart({x: {display: false}, y: axis(long)});
    const chart = createChart({x: {display: false}, y: stacked(long), y2: stacked(long)});

    expect(chart.scales.y.width).toBeCloseToPixel(single.scales.y.width);
    expect(chart.scales.y2.width).toBeCloseToPixel(single.scales.y.width);
  });

  it('should not draw the chart area over a stack of axes with different widths', function() {
    const chart = createChart({x: {display: false}, y: stacked('1234567'), y2: stacked('1')});

    expect(chart.chartArea.left).toBeCloseToPixel(chart.scales.y.right);
  });

  it('should count a stack as one column for the axes beside it', function() {
    const right = axis(long, {position: 'right'});
    const single = createChart({x: {display: false}, y: axis('1'), y3: right});
    const chart = createChart({x: {display: false}, y: stacked('1'), y2: stacked('1'), y3: right});

    expect(chart.scales.y3.width).toBeCloseToPixel(single.scales.y3.width);
  });

  it.each([
    ['two stacks', {position: 'left', stack: 's'}, {position: 'left', stack: 't'}],
    ['the same stack on both sides', {position: 'left', stack: 's'}, {position: 'right', stack: 's'}],
    ['two axes at the center', {position: 'center', stack: 's'}, {position: 'center', stack: 's'}],
    ['two axes at a value', {position: {x: 0}, stack: 's'}, {position: {x: 1}, stack: 's'}]
  ])('should count %s as two columns', function(_, y, y2) {
    const beside = createChart({x: {display: false}, y: axis('1', {...y, stack: undefined}), y2: axis('1', {...y2, stack: undefined}), y3: axis(long)});
    const chart = createChart({x: {display: false}, y: axis('1', y), y2: axis('1', y2), y3: axis(long)});

    expect(chart.scales.y3.width).toBeCloseToPixel(beside.scales.y3.width);
  });

  it('should place the chart area beside a stack of three axes', function() {
    const chart = createChart({x: {display: false}, y: stacked(long), y2: stacked('12'), y3: stacked('1')});

    expect(chart.chartArea.left).toBeCloseToPixel(chart.scales.y.right);
  });

  it.each([
    ['last', ['abc', 0], [long, 90]],
    ['first', [long, 90], ['abc', 0]]
  ])('should keep stacked x axes inside the canvas when the tallest is %s', function(_, first, second) {
    const x = ([text, rotation]) => ({
      position: 'bottom',
      stack: 's',
      ticks: {callback: () => text, minRotation: rotation, maxRotation: rotation}
    });
    const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const single = createChart({y: axis('1'), x: x([long, 90])}, labels);
    const chart = createChart({y: axis('1'), x: x(first), x2: x(second)}, labels);

    expect(chart.scales.x2.bottom).toBeCloseToPixel(240);
    expect(chart.chartArea.bottom).toBeCloseToPixel(single.chartArea.bottom);
  });

  it.each([
    ['an x axis at a value', {x2: {position: {y: 500}, stack: 's', stackWeight: 2}}, 'x2', 'width'],
    ['a y axis at a value', {y2: {position: {x: 0}, stack: 's', stackWeight: 2}}, 'y2', 'height'],
    ['a y axis at the center', {y2: {position: 'center', stack: 's', stackWeight: 2}}, 'y2', 'height'],
    ['a y axis without a stack', {y2: {position: 'left', stackWeight: 2}}, 'y2', 'height'],
    ['a y axis with a weight of 0', {y2: {position: 'left', stackWeight: 0}}, 'y2', 'height']
  ])('should not size %s by its stackWeight', function(_, scales, id, size) {
    const chart = createChart({x: {}, y: {position: 'left', stack: 's', stackWeight: 2}, ...scales});

    expect(chart.scales[id][size]).toBeCloseToPixel(chart.chartArea[size]);
  });

  it('should give no room to a box with a negative height', function() {
    const createWithTitle = title => window.acquireChart({
      type: 'line',
      data: {labels: ['a', 'b'], datasets: [{data: [0, 1]}]},
      options: {responsive: false, animation: false, plugins: {title}}
    }, {canvas: {width: 400, height: 240}});
    const plain = createWithTitle({display: false});
    const chart = createWithTitle({display: true, text: 'T', padding: -30});

    expect(chart.chartArea.top).toBeCloseToPixel(plain.chartArea.top);
    expect(chart.chartArea.bottom).toBeCloseToPixel(plain.chartArea.bottom);
  });

  it('should give back the room of a box that is narrower when it is fitted again', function() {
    const box = {
      position: 'left',
      options: {},
      isHorizontal: () => false,
      update(width, height) {
        this.width = height / 4;
        this.height = height;
      },
      draw() {}
    };
    const chart = window.acquireChart({
      type: 'line',
      data: {labels: ['a', 'b'], datasets: [{data: [0, 1]}]},
      options: {responsive: false, animation: false},
      plugins: [{id: 'narrowing', beforeInit: instance => Chart.layouts.addBox(instance, box)}]
    }, {canvas: {width: 400, height: 240}});

    expect(chart.chartArea.left).toBeCloseToPixel(box.right);
  });
});
