const tooltipPlugin = Chart.registry.getPlugin('tooltip');
const Tooltip = tooltipPlugin._element;

describe('Plugin.Tooltip', function() {
  describe('config', function() {
    const arcTypes = ['doughnut', 'pie', 'polarArea'];

    it.each(arcTypes)('should preserve multiline labels and default missing labels to an empty string for %s', function(type) {
      const chart = window.acquireChart({
        type,
        data: {
          labels: [['First', 'line']],
          datasets: [{data: [12, 15]}]
        }
      });
      const controller = chart.getDatasetMeta(0).controller;
      expect(controller.getLabelAndValue(0).label).toEqual(['First', 'line']);
      expect(controller.getLabelAndValue(1).label).toBe('');
    });

    it.each([...arcTypes, 'radar'])('should keep numeric zero labels in %s tooltips', async function(type) {
      const chart = window.acquireChart({
        type,
        data: {
          labels: [0, ''],
          datasets: [{label: 'Series', data: [12, 15]}]
        }
      });

      await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[0]);
      expect(chart.tooltip.title).toEqual(['0']);

      chart.options.plugins.tooltip.mode = 'dataset';
      chart.update();
      await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[1]);
      expect(chart.tooltip.body[0].lines).toEqual(['0: 12']);
      expect(chart.tooltip.body[1].lines).toEqual(['15']);
    });

    it('should only add a separator for labeled points in dataset mode', async function() {
      const chart = window.acquireChart({
        type: 'scatter',
        data: {
          labels: ['First', ''],
          datasets: [{label: 'Series', data: [{x: 1, y: 2}, {x: 3, y: 4}]}]
        },
        options: {plugins: {tooltip: {mode: 'dataset'}}}
      });

      await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[0]);
      expect(chart.tooltip.title).toEqual(['Series']);
      expect(chart.tooltip.body[0].lines).toEqual(['First: (1, 2)']);
      expect(chart.tooltip.body[1].lines).toEqual(['(3, 4)']);
    });

    it('should not include the dataset label in the body string if not defined', function() {
      var data = {
        datasets: [{
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      };
      var tooltipItem = {
        index: 1,
        datasetIndex: 0,
        dataset: data.datasets[0],
        label: 'Point 2',
        formattedValue: '20'
      };

      var label = Chart.defaults.plugins.tooltip.callbacks.label(tooltipItem);
      expect(label).toBe('20');

      data.datasets[0].label = 'My dataset';
      label = Chart.defaults.plugins.tooltip.callbacks.label(tooltipItem);
      expect(label).toBe('My dataset: 20');
    });
  });

  describe('index mode', function() {
    it('should omit a hidden bar when hovering a visible bar at the same index', async function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['Jan', 'Feb'],
          datasets: [{data: [18, 42]}, {data: [26, 30]}]
        },
        options: {interaction: {mode: 'index', intersect: true}}
      });

      chart.hide(0, 1);
      const bar = chart.getDatasetMeta(1).data[1];
      await triggerMouseEvent(chart, 'mousemove', bar.getCenterPoint());

      expect(chart.tooltip.getActiveElements().map(item => item.datasetIndex)).toEqual([1]);
      expect(chart.tooltip.dataPoints.map(item => item.raw)).toEqual([30]);
    });

    it('should omit a bar that is hidden while the pointer is on its index', async function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['Jan', 'Feb'],
          datasets: [{data: [18, 42]}, {data: [26, 30]}]
        },
        options: {interaction: {mode: 'index', intersect: true}}
      });
      const bar = chart.getDatasetMeta(1).data[1];
      await triggerMouseEvent(chart, 'mousemove', bar.getCenterPoint());
      expect(chart.tooltip.dataPoints.map(item => item.raw)).toEqual([42, 30]);

      chart.hide(0, 1);

      expect(chart.tooltip.dataPoints.map(item => item.raw)).toEqual([30]);
    });

    it('Should only use x distance when intersect is false', async function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }, {
            label: 'Dataset 2',
            data: [40, 40, 40],
            pointHoverBorderColor: 'rgb(0, 0, 255)',
            pointHoverBackgroundColor: 'rgb(0, 255, 255)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          plugins: {
            tooltip: {
              mode: 'index',
              intersect: false,
              padding: {
                left: 6,
                top: 6,
                right: 6,
                bottom: 6
              }
            }
          },
          hover: {
            mode: 'index',
            intersect: false
          }
        }
      });

      // Trigger an event over top of the
      var meta = chart.getDatasetMeta(0);
      var point = meta.data[1];

      // Check and see if tooltip was displayed
      var tooltip = chart.tooltip;
      var defaults = Chart.defaults;

      await triggerMouseEvent(chart, 'mousemove', {x: point.x, y: chart.chartArea.top + 10});

      expect(tooltip.options.padding).toEqualOptions({
        left: 6,
        top: 6,
        right: 6,
        bottom: 6,
      });
      expect(tooltip.xAlign).toEqual('left');
      expect(tooltip.yAlign).toEqual('center');
      expect(tooltip.options.bodyColor).toEqual('#fff');

      expect(tooltip.options.bodyFont).toEqualOptions({
        family: defaults.font.family,
        style: defaults.font.style,
        size: defaults.font.size,
      });

      expect(tooltip.options).toEqualOptions({
        bodyAlign: 'left',
        bodySpacing: 2,
      });

      expect(tooltip.options.titleColor).toEqual('#fff');
      expect(tooltip.options.titleFont).toEqualOptions({
        family: defaults.font.family,
        weight: 'bold',
        size: defaults.font.size,
      });

      expect(tooltip.options).toEqualOptions({
        titleAlign: 'left',
        titleSpacing: 2,
        titleMarginBottom: 6,
      });

      expect(tooltip.options.footerColor).toEqual('#fff');
      expect(tooltip.options.footerFont).toEqualOptions({
        family: defaults.font.family,
        weight: 'bold',
        size: defaults.font.size,
      });

      expect(tooltip.options).toEqualOptions({
        footerAlign: 'left',
        footerSpacing: 2,
        footerMarginTop: 6,
      });

      expect(tooltip.options).toEqualOptions({
        // Appearance
        caretSize: 5,
        caretPadding: 2,
        cornerRadius: 6,
        backgroundColor: 'rgba(0,0,0,0.8)',
        multiKeyBackground: '#fff',
        displayColors: true
      });

      expect(tooltip).toEqual(expect.objectContaining({
        opacity: 1,

        // Text
        title: ['Point 2'],
        beforeBody: [],
        body: [{
          before: [],
          lines: ['Dataset 1: 20'],
          after: []
        }, {
          before: [],
          lines: ['Dataset 2: 40'],
          after: []
        }],
        afterBody: [],
        footer: [],
        labelColors: [{
          borderColor: defaults.borderColor,
          backgroundColor: defaults.backgroundColor,
          borderWidth: 1,
          borderDash: undefined,
          borderDashOffset: undefined,
          borderRadius: 0,
        }, {
          borderColor: defaults.borderColor,
          backgroundColor: defaults.backgroundColor,
          borderWidth: 1,
          borderDash: undefined,
          borderDashOffset: undefined,
          borderRadius: 0,
        }]
      }));

      expect(tooltip.x).toBeCloseToPixel(266);
      expect(tooltip.y).toBeCloseToPixel(150);
    });

    it('Should only display if intersecting if intersect is set', async function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }, {
            label: 'Dataset 2',
            data: [40, 40, 40],
            pointHoverBorderColor: 'rgb(0, 0, 255)',
            pointHoverBackgroundColor: 'rgb(0, 255, 255)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          plugins: {
            tooltip: {
              mode: 'index',
              intersect: true
            }
          }
        }
      });

      // Trigger an event over top of the
      var meta = chart.getDatasetMeta(0);
      var point = meta.data[1];

      await triggerMouseEvent(chart, 'mousemove', {x: point.x, y: 0});
      // Check and see if tooltip was displayed
      var tooltip = chart.tooltip;

      expect(tooltip).toEqual(expect.objectContaining({
        opacity: 0,
      }));
    });
  });

  it.each(['bar', 'doughnut'])('should omit data hidden with toggleDataVisibility from a %s chart in dataset mode', async function(type) {
    const chart = window.acquireChart({
      type,
      data: {
        labels: ['Jan', 'Feb'],
        datasets: [{data: [18, 42]}, {data: [26, 30]}]
      },
      options: {interaction: {mode: 'dataset', intersect: true}}
    });

    chart.toggleDataVisibility(0);
    chart.update();
    const element = chart.getDatasetMeta(1).data[1];
    await triggerMouseEvent(chart, 'mousemove', element.getCenterPoint());

    expect(chart.tooltip.dataPoints.map(item => item.raw)).toEqual([30]);
  });

  it('Should display in single mode', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'nearest',
            intersect: true
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta = chart.getDatasetMeta(0);
    var point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip.options.padding).toEqual(6);
    expect(tooltip.xAlign).toEqual('left');
    expect(tooltip.yAlign).toEqual('center');

    expect(tooltip.options.bodyFont).toEqual(expect.objectContaining({
      family: defaults.font.family,
      style: defaults.font.style,
      size: defaults.font.size,
    }));

    expect(tooltip.options).toEqualOptions({
      bodyAlign: 'left',
      bodySpacing: 2,
    });

    expect(tooltip.options.titleFont).toEqual(expect.objectContaining({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    }));

    expect(tooltip.options).toEqualOptions({
      titleAlign: 'left',
      titleSpacing: 2,
      titleMarginBottom: 6,
    });

    expect(tooltip.options.footerFont).toEqualOptions({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    });

    expect(tooltip.options).toEqualOptions({
      footerAlign: 'left',
      footerSpacing: 2,
      footerMarginTop: 6,
    });

    expect(tooltip.options).toEqualOptions({
      // Appearance
      caretSize: 5,
      caretPadding: 2,
      cornerRadius: 6,
      backgroundColor: 'rgba(0,0,0,0.8)',
      multiKeyBackground: '#fff',
      displayColors: true
    });

    expect(tooltip.opacity).toEqual(1);
    expect(tooltip.title).toEqual(['Point 2']);
    expect(tooltip.beforeBody).toEqual([]);
    expect(tooltip.body).toEqual([{
      before: [],
      lines: ['Dataset 1: 20'],
      after: []
    }]);
    expect(tooltip.afterBody).toEqual([]);
    expect(tooltip.footer).toEqual([]);
    expect(tooltip.labelTextColors).toEqual(['#fff']);

    expect(tooltip.labelColors).toEqual([{
      borderColor: defaults.borderColor,
      backgroundColor: defaults.backgroundColor,
      borderWidth: 1,
      borderDash: undefined,
      borderDashOffset: undefined,
      borderRadius: 0,
    }]);

    expect(tooltip.x).toBeCloseToPixel(267);
    expect(tooltip.y).toBeCloseToPixel(308);
  });

  it('Should display information from user callbacks', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            callbacks: {
              beforeTitle: function() {
                return 'beforeTitle';
              },
              title: function() {
                return 'title';
              },
              afterTitle: function() {
                return 'afterTitle';
              },
              beforeBody: function() {
                return 'beforeBody';
              },
              beforeLabel: function() {
                return 'beforeLabel';
              },
              label: function() {
                return 'label';
              },
              afterLabel: function() {
                return 'afterLabel';
              },
              afterBody: function() {
                return 'afterBody';
              },
              beforeFooter: function() {
                return 'beforeFooter';
              },
              footer: function() {
                return 'footer';
              },
              afterFooter: function() {
                return 'afterFooter';
              },
              labelTextColor: function() {
                return 'labelTextColor';
              },
              labelPointStyle: function() {
                return {
                  pointStyle: 'labelPointStyle',
                  rotation: 42
                };
              }
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta = chart.getDatasetMeta(0);
    var point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip.options.padding).toEqual(6);
    expect(tooltip.xAlign).toEqual('left');
    expect(tooltip.yAlign).toEqual('center');

    expect(tooltip.options.bodyFont).toEqual(expect.objectContaining({
      family: defaults.font.family,
      style: defaults.font.style,
      size: defaults.font.size,
    }));

    expect(tooltip.options).toEqualOptions({
      bodyAlign: 'left',
      bodySpacing: 2,
    });

    expect(tooltip.options.titleFont).toEqual(expect.objectContaining({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    }));

    expect(tooltip.options).toEqualOptions({
      titleSpacing: 2,
      titleMarginBottom: 6,
    });

    expect(tooltip.options.footerFont).toEqual(expect.objectContaining({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    }));

    expect(tooltip.options).toEqualOptions({
      footerAlign: 'left',
      footerSpacing: 2,
      footerMarginTop: 6,
    });

    expect(tooltip.options).toEqualOptions({
      // Appearance
      caretSize: 5,
      caretPadding: 2,
      cornerRadius: 6,
      backgroundColor: 'rgba(0,0,0,0.8)',
      multiKeyBackground: '#fff',
    });

    expect(tooltip).toEqual(expect.objectContaining({
      opacity: 1,

      // Text
      title: ['beforeTitle', 'title', 'afterTitle'],
      beforeBody: ['beforeBody'],
      body: [{
        before: ['beforeLabel'],
        lines: ['label'],
        after: ['afterLabel']
      }, {
        before: ['beforeLabel'],
        lines: ['label'],
        after: ['afterLabel']
      }],
      afterBody: ['afterBody'],
      footer: ['beforeFooter', 'footer', 'afterFooter'],
      labelTextColors: ['labelTextColor', 'labelTextColor'],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }, {
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }],
      labelPointStyles: [{
        pointStyle: 'labelPointStyle',
        rotation: 42
      }, {
        pointStyle: 'labelPointStyle',
        rotation: 42
      }]
    }));

    expect(tooltip.x).toBeCloseToPixel(267);
    expect(tooltip.y).toBeCloseToPixel(58);
  });

  it('Should provide context object to user callbacks', async function() {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [{x: 1, y: 10}, {x: 2, y: 20}, {x: 3, y: 30}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'linear'
          }
        },
        plugins: {
          tooltip: {
            mode: 'index',
            callbacks: {
              beforeLabel: function(ctx) {
                return ctx.parsed.x + ',' + ctx.parsed.y;
              }
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    const meta = chart.getDatasetMeta(0);
    const point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);
    expect(chart.tooltip.body[0].before).toEqual(['2,20']);
  });

  it('Should allow sorting items', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            itemSort: function(a, b) {
              return a.datasetIndex > b.datasetIndex ? -1 : 1;
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta0 = chart.getDatasetMeta(0);
    var point0 = meta0.data[1];

    await triggerMouseEvent(chart, 'mousemove', point0);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip).toEqual(expect.objectContaining({
      // Positioning
      xAlign: 'left',
      yAlign: 'center',

      // Text
      title: ['Point 2'],
      beforeBody: [],
      body: [{
        before: [],
        lines: ['Dataset 2: 40'],
        after: []
      }, {
        before: [],
        lines: ['Dataset 1: 20'],
        after: []
      }],
      afterBody: [],
      footer: [],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }, {
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }]
    }));

    expect(tooltip.x).toBeCloseToPixel(267);
    expect(tooltip.y).toBeCloseToPixel(150);
  });

  it('Should allow reversing items', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            reverse: true
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta0 = chart.getDatasetMeta(0);
    var point0 = meta0.data[1];

    await triggerMouseEvent(chart, 'mousemove', point0);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip).toEqual(expect.objectContaining({
      // Positioning
      xAlign: 'left',
      yAlign: 'center',

      // Text
      title: ['Point 2'],
      beforeBody: [],
      body: [{
        before: [],
        lines: ['Dataset 2: 40'],
        after: []
      }, {
        before: [],
        lines: ['Dataset 1: 20'],
        after: []
      }],
      afterBody: [],
      footer: [],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }, {
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }]
    }));

    expect(tooltip.x).toBeCloseToPixel(267);
    expect(tooltip.y).toBeCloseToPixel(150);
  });

  it('Should follow dataset order', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)',
          order: 10
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)',
          order: 5
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index'
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta0 = chart.getDatasetMeta(0);
    var point0 = meta0.data[1];

    await triggerMouseEvent(chart, 'mousemove', point0);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip).toEqual(expect.objectContaining({
      // Positioning
      xAlign: 'left',
      yAlign: 'center',

      // Text
      title: ['Point 2'],
      beforeBody: [],
      body: [{
        before: [],
        lines: ['Dataset 2: 40'],
        after: []
      }, {
        before: [],
        lines: ['Dataset 1: 20'],
        after: []
      }],
      afterBody: [],
      footer: [],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }, {
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }]
    }));

    expect(tooltip.x).toBeCloseToPixel(267);
    expect(tooltip.y).toBeCloseToPixel(150);
  });

  it('should filter items from the tooltip using the callback', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)',
          tooltipHidden: true
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            filter: function(tooltipItem, index, tooltipItems, data) {
              // For testing purposes remove the first dataset that has a tooltipHidden property
              return !data.datasets[tooltipItem.datasetIndex].tooltipHidden;
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta0 = chart.getDatasetMeta(0);
    var point0 = meta0.data[1];

    await triggerMouseEvent(chart, 'mousemove', point0);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip).toEqual(expect.objectContaining({
      // Positioning
      xAlign: 'left',
      yAlign: 'center',

      // Text
      title: ['Point 2'],
      beforeBody: [],
      body: [{
        before: [],
        lines: ['Dataset 2: 40'],
        after: []
      }],
      afterBody: [],
      footer: [],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }]
    }));
  });

  it('should hide the tooltip and not run content callbacks when all items are filtered out', async function() {
    var titleCallback = vi.fn();
    var beforeBodyCallback = vi.fn();
    var labelCallback = vi.fn();
    var footerCallback = vi.fn();
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30]
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            filter: function() {
              return false;
            },
            callbacks: {
              title: titleCallback,
              beforeBody: beforeBodyCallback,
              label: labelCallback,
              footer: footerCallback
            }
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    var point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);

    expect(titleCallback).not.toHaveBeenCalled();
    expect(beforeBodyCallback).not.toHaveBeenCalled();
    expect(labelCallback).not.toHaveBeenCalled();
    expect(footerCallback).not.toHaveBeenCalled();
    expect(chart.tooltip.opacity).toBe(0);
  });

  it('should stay drawable while fading out after all items become filtered', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30]
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            filter: function(item) {
              return item.dataIndex !== 2;
            },
            callbacks: {
              title: function() {
                return 'Title';
              },
              beforeBody: function() {
                return 'Before body';
              },
              afterBody: function() {
                return 'After body';
              },
              footer: function() {
                return 'Footer';
              }
            }
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);

    // Show the tooltip on an accepted item, then move to a filtered one
    await triggerMouseEvent(chart, 'mousemove', meta.data[1]);
    expect(chart.tooltip.body.length).toBe(1);
    await triggerMouseEvent(chart, 'mousemove', meta.data[2]);

    expect(chart.tooltip.title).toEqual([]);
    expect(chart.tooltip.beforeBody).toEqual([]);
    expect(chart.tooltip.body).toEqual([]);
    expect(chart.tooltip.afterBody).toEqual([]);
    expect(chart.tooltip.footer).toEqual([]);

    // Drawing mid fade-out must not throw with the cleared label colors
    chart.tooltip.opacity = 0.5;
    expect(function() {
      chart.tooltip.draw(chart.ctx);
    }).not.toThrow();
  });

  it('should keep the content while fading out after leaving the chart', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30]
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index'
          }
        }
      }
    });

    await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[1]);
    await triggerMouseEvent(chart, 'mouseout', {x: 0, y: 0});

    expect(chart.tooltip.body.length).toBe(1);

    // Drawing mid fade-out must not throw with the kept content
    chart.tooltip.opacity = 0.5;
    expect(function() {
      chart.tooltip.draw(chart.ctx);
    }).not.toThrow();
  });

  it('should not report a position change for repeated events on filtered items', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30]
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            filter: function() {
              return false;
            }
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    var point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);

    var updateSpy = vi.spyOn(chart.tooltip, 'update');
    await triggerMouseEvent(chart, 'mousemove', point);

    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('should set the caretPadding based on a config setting', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)',
          tooltipHidden: true
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            caretPadding: 10
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta0 = chart.getDatasetMeta(0);
    var point0 = meta0.data[1];

    await triggerMouseEvent(chart, 'mousemove', point0);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;

    expect(tooltip.options).toEqualOptions({
      // Positioning
      caretPadding: 10,
    });
  });

  it.each(['line', 'bar'])('Should have dataPoints in a %s chart', async function(type) {
    var chart = window.acquireChart({
      type: type,
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'nearest',
            intersect: true
          }
        }
      }
    });

    // Trigger an event over top of the element
    var pointIndex = 1;
    var datasetIndex = 0;
    var point = chart.getDatasetMeta(datasetIndex).data[pointIndex];

    await triggerMouseEvent(chart, 'mousemove', point);
    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;

    expect(tooltip instanceof Object).toBe(true);
    expect(tooltip.dataPoints instanceof Array).toBe(true);
    expect(tooltip.dataPoints.length).toBe(1);

    var tooltipItem = tooltip.dataPoints[0];

    expect(tooltipItem.dataIndex).toBe(pointIndex);
    expect(tooltipItem.datasetIndex).toBe(datasetIndex);
    expect(typeof tooltipItem.label).toBe('string');
    expect(tooltipItem.label).toBe(chart.data.labels[pointIndex]);
    expect(typeof tooltipItem.formattedValue).toBe('string');
    expect(tooltipItem.formattedValue).toBe('' + chart.data.datasets[datasetIndex].data[pointIndex]);
  });

  it('Should not update if active element has not changed', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'nearest',
            intersect: true,
            callbacks: {
              title: function() {
                return 'registering callback...';
              }
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta = chart.getDatasetMeta(0);
    var firstPoint = meta.data[1];

    var tooltip = chart.tooltip;
    vi.spyOn(tooltip, 'update');

    // First dispatch change event, should update tooltip
    await triggerMouseEvent(chart, 'mousemove', firstPoint);
    expect(tooltip.update).toHaveBeenCalledWith(true, undefined);

    // Reset calls
    tooltip.update.mockClear();

    // Second dispatch change event (same event), should not update tooltip
    await triggerMouseEvent(chart, 'mousemove', firstPoint);
    expect(tooltip.update).not.toHaveBeenCalled();
  });

  it('Should update if active elements are the same, but the position has changed', async function() {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        scales: {
          x: {
            stacked: true,
          },
          y: {
            stacked: true
          }
        },
        plugins: {
          tooltip: {
            mode: 'nearest',
            position: 'nearest',
            intersect: true,
            callbacks: {
              title: function() {
                return 'registering callback...';
              }
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    const meta = chart.getDatasetMeta(0);
    const firstPoint = meta.data[1];

    const meta2 = chart.getDatasetMeta(1);
    const secondPoint = meta2.data[1];

    const tooltip = chart.tooltip;
    vi.spyOn(tooltip, 'update').mockImplementation(() => {});

    // First dispatch change event, should update tooltip
    await triggerMouseEvent(chart, 'mousemove', firstPoint);
    expect(tooltip.update).toHaveBeenCalledWith(true, undefined);

    // Reset calls
    tooltip.update.mockClear();

    // Second dispatch change event (same event), should update tooltip
    // because position mode is 'nearest'
    await triggerMouseEvent(chart, 'mousemove', secondPoint);
    expect(tooltip.update).toHaveBeenCalledWith(true, undefined);
  });

  describe('positioners', function() {
    it('Should call custom positioner with correct parameters and scope', async function() {

      tooltipPlugin.positioners.test = function() {
        return {x: 0, y: 0};
      };

      vi.spyOn(tooltipPlugin.positioners, 'test');

      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }, {
            label: 'Dataset 2',
            data: [40, 40, 40],
            pointHoverBorderColor: 'rgb(0, 0, 255)',
            pointHoverBackgroundColor: 'rgb(0, 255, 255)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          plugins: {
            tooltip: {
              mode: 'nearest',
              position: 'test'
            }
          }
        }
      });

      // Trigger an event over top of the
      var pointIndex = 1;
      var datasetIndex = 0;
      var meta = chart.getDatasetMeta(datasetIndex);
      var point = meta.data[pointIndex];
      var fn = tooltipPlugin.positioners.test;

      await triggerMouseEvent(chart, 'mousemove', point);
      expect(fn.mock.calls.length).toBe(2);
      expect(fn.mock.calls[0][0] instanceof Array).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(fn.mock.calls[0][1], 'x')).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(fn.mock.calls[0][1], 'y')).toBe(true);
      expect(fn.mock.contexts[0] instanceof Tooltip).toBe(true);
    });

    it('Should ignore same x position when calculating average position with index interaction on stacked bar', async function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)',
            stack: 'stack1',
          }, {
            label: 'Dataset 2',
            data: [40, 40, 40],
            pointHoverBorderColor: 'rgb(0, 0, 255)',
            pointHoverBackgroundColor: 'rgb(0, 255, 255)',
            stack: 'stack1',
          }, {
            label: 'Dataset 3',
            data: [90, 100, 110],
            pointHoverBorderColor: 'rgb(0, 0, 255)',
            pointHoverBackgroundColor: 'rgb(0, 255, 255)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          interaction: {
            mode: 'index'
          },
          plugins: {
            position: 'average',
          },
        }
      });

      // Trigger an event over top of the
      var pointIndex = 1;
      var datasetIndex = 0;
      var meta = chart.getDatasetMeta(datasetIndex);
      var point = meta.data[pointIndex];
      await triggerMouseEvent(chart, 'mousemove', point);

      var tooltipModel = chart.tooltip;
      const activeElements = tooltipModel.getActiveElements();

      const xPositionArray = activeElements.map((element) => element.element.x);
      const xPositionArrayAverage = xPositionArray.reduce((a, b) => a + b) / xPositionArray.length;

      const xPositionSet = new Set(xPositionArray);
      const xPositionSetAverage = [...xPositionSet].reduce((a, b) => a + b) / xPositionSet.size;

      expect(xPositionArray.length).toBe(3);
      expect(xPositionSet.size).toBe(2);
      expect(tooltipModel.caretX).not.toBe(xPositionArrayAverage);
      expect(tooltipModel.caretX).toBe(xPositionSetAverage);
    });

    describe('bars cut off by the chart area', function() {
      function acquireCutOffChart(position) {
        return window.acquireChart({
          type: 'bar',
          data: {
            labels: ['a'],
            datasets: [{data: [100]}, {data: [40]}]
          },
          options: {
            animation: false,
            interaction: {mode: 'index', intersect: false},
            scales: {y: {max: 50}},
            plugins: {
              tooltip: {animation: false, position}
            }
          }
        });
      }

      it('average anchors a cut-off bar in its visible part and a bar inside at its head', async function() {
        const chart = acquireCutOffChart('average');
        const {chartArea} = chart;
        const cutOff = chart.getDatasetMeta(0).data[0];
        const inside = chart.getDatasetMeta(1).data[0];

        await triggerMouseEvent(chart, 'mousemove', {x: (cutOff.x + inside.x) / 2, y: inside.y});
        const tooltip = chart.tooltip;
        expect(tooltip.dataPoints.map(item => item.datasetIndex)).toEqual([0, 1]);
        const cutOffAnchor = (chartArea.top + cutOff.base) / 2;
        expect(tooltip.caretX).toBeCloseToPixel((cutOff.x + inside.x) / 2);
        expect(tooltip.caretY).toBeCloseToPixel((cutOffAnchor + inside.y) / 2);
      });

      it('nearest picks a cut-off bar by its visible part and anchors it there', async function() {
        const chart = acquireCutOffChart('nearest');
        const {chartArea} = chart;
        const y = chart.scales.y;
        const cutOff = chart.getDatasetMeta(0).data[0];
        const inside = chart.getDatasetMeta(1).data[0];

        // Nearer the visible centre of the cut-off bar (25) than the centre of the other (20),
        // but further from the centre of the whole cut-off bar (50).
        await triggerMouseEvent(chart, 'mousemove', {x: (cutOff.x + inside.x) / 2, y: y.getPixelForValue(27)});
        const tooltip = chart.tooltip;
        expect(tooltip.dataPoints.map(item => item.datasetIndex)).toEqual([0, 1]);
        expect(tooltip.caretX).toBeCloseToPixel(cutOff.x);
        expect(tooltip.caretY).toBeCloseToPixel((chartArea.top + cutOff.base) / 2);
      });
    });

    it('Should not fail with all hiden data elements on the average positioner', function() {
      const averagePositioner = tooltipPlugin.positioners.average;

      // Simulate `hasValue` returns false
      expect(() => averagePositioner([{x: 'invalidNumber', y: 'invalidNumber'}])).not.toThrow();
      const result = averagePositioner([{x: 'invalidNumber', y: 'invalidNumber'}]);
      expect(result).toBe(false);
    });
  });

  it.each([
    ['animation: false', {animation: false}],
    ['animations: false', {animations: false}],
    ['animations.numbers: false', {animations: {numbers: false}}],
    ['animations.x disabled', {animations: {x: {duration: 0}}}],
    ['animations.y disabled', {animations: {y: {duration: 0}}}],
  ])('should follow its point when %s and the chart animates', async function(_name, tooltipOptions) {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [1, 10]}]
      },
      options: {
        animation: {duration: 1000},
        plugins: {
          tooltip: tooltipOptions
        }
      }
    });

    const bar = chart.getDatasetMeta(0).data[0];
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', bar.getCenterPoint());
    Chart.animator._update(Date.now() + 500);
    const initialCaretY = chart.tooltip.caretY;
    const initialTooltipY = chart.tooltip.y;
    expect(initialCaretY).toBeCloseToPixel(bar.tooltipPosition().y);
    expect(chart.tooltip.body[0].lines).toEqual(['1']);

    chart.data.datasets[0].data = [10, 1];
    chart.update();
    expect(chart.tooltip.body[0].lines).toEqual(['10']);

    const start = Date.now();
    Chart.animator._update(start + 500);
    expect(chart.tooltip.caretY).toBeCloseToPixel(bar.tooltipPosition().y);
    expect(chart.tooltip.caretY).not.toBeCloseToPixel(initialCaretY);

    Chart.animator._update(start + 1500);
    expect(chart.tooltip.caretY).toBeCloseToPixel(bar.tooltipPosition().y);
    if (!tooltipOptions.animations || !tooltipOptions.animations.x) {
      expect(chart.tooltip.y).not.toBeCloseToPixel(initialTooltipY);
    }
  });

  it.each([
    ['only external', {enabled: false}],
    ['external and animation: false', {animation: false}]
  ])('should call external once with the new position after its point has moved with %s', async function(_name, tooltipOptions) {
    const external = vi.fn(({tooltip}) => tooltip.caretY);
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [1, 10]}]
      },
      options: {
        animation: {duration: 1000},
        plugins: {
          tooltip: {external, ...tooltipOptions}
        }
      }
    });
    const bar = chart.getDatasetMeta(0).data[0];
    Chart.animator._update(Date.now() + 1500);
    const {x, y} = bar.getCenterPoint();
    await triggerMouseEvent(chart, 'mousemove', {x, y});

    chart.data.datasets[0].data = [10, 1];
    chart.update();
    const start = Date.now();
    Chart.animator._update(start + 1500);
    Chart.animator._update(start + 3000);
    external.mockClear();
    await triggerMouseEvent(chart, 'mousemove', {x: x + 1, y});
    await triggerMouseEvent(chart, 'mousemove', {x: x + 2, y});
    expect(external).toHaveBeenCalledTimes(1);
    expect(external.mock.results[0].value).toBeCloseToPixel(bar.tooltipPosition().y);
  });

  it.each([
    ['default animations', {}],
    ['animation: false', {animation: false}],
    ['animations.x disabled', {animations: {x: {duration: 0}}}]
  ])('should stay where a plugin moves it with %s', async function(_name, tooltipOptions) {
    const drawn = [];
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [1, 10]}]
      },
      options: {
        animation: {duration: 1000},
        plugins: {
          tooltip: tooltipOptions
        }
      },
      plugins: [{
        id: 'move',
        beforeTooltipDraw(_chart, {tooltip}) {
          Object.assign(tooltip, {x: 5, y: 6, caretX: 7, caretY: 8});
        },
        afterTooltipDraw(_chart, {tooltip}) {
          const {x, y, caretX, caretY} = tooltip;
          drawn.push([x, y, caretX, caretY].join());
        }
      }]
    });
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[1].getCenterPoint());
    Chart.animator._update(Date.now() + 1500);
    chart.draw();
    expect(new Set(drawn)).toEqual(new Set(['5,6,7,8']));

    chart.data.datasets[0].data = [1, 5];
    chart.update();
    Chart.animator._update(Date.now() + 1500);
    chart.draw();
    expect(drawn.pop()).toBe('5,6,7,8');
  });

  it('should move the caret when the box stays at the edge', async function() {
    const chart = window.acquireChart({
      type: 'scatter',
      data: {
        datasets: [{data: [{x: 0, y: 5}]}]
      },
      options: {
        animation: {duration: 1000},
        interaction: {mode: 'nearest', intersect: false},
        scales: {
          x: {display: false, min: 0, max: 100},
          y: {display: false, min: 0, max: 10}
        },
        plugins: {
          tooltip: {animation: false, xAlign: 'center', yAlign: 'top'}
        }
      }
    });
    const point = chart.getDatasetMeta(0).data[0];
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', point.getCenterPoint());
    Chart.animator._update(Date.now() + 1500);

    chart.data.datasets[0].data[0].x = 4;
    chart.update();
    const start = Date.now();
    Chart.animator._update(start + 500);
    Chart.animator._update(start + 1500);
    chart.draw();

    expect(chart.tooltip.x).toBe(0);
    expect(chart.tooltip.caretX).toBeCloseToPixel(point.x);
  });

  it('should call external after its point has moved when only the box is animated and stays at the edge', async function() {
    const external = vi.fn(({tooltip}) => tooltip.caretX);
    const chart = window.acquireChart({
      type: 'scatter',
      data: {
        datasets: [{data: [{x: 0, y: 5}]}]
      },
      options: {
        animation: {duration: 1000},
        interaction: {mode: 'nearest', intersect: false},
        scales: {
          x: {display: false, min: 0, max: 100},
          y: {display: false, min: 0, max: 10}
        },
        plugins: {
          tooltip: {
            external,
            xAlign: 'center',
            yAlign: 'top',
            animations: {caretX: {duration: 0}, caretY: {duration: 0}}
          }
        }
      }
    });
    const point = chart.getDatasetMeta(0).data[0];
    const {x, y} = point.getCenterPoint();
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', {x, y});
    Chart.animator._update(Date.now() + 1500);

    chart.data.datasets[0].data[0].x = 4;
    chart.update();
    const start = Date.now();
    Chart.animator._update(start + 1500);
    Chart.animator._update(start + 3000);
    external.mockClear();
    await triggerMouseEvent(chart, 'mousemove', {x: x + 1, y});
    expect(external).toHaveBeenCalledTimes(1);
    expect(external.mock.results[0].value).toBeCloseToPixel(point.x);
  });

  it.each([
    ['default animations', {}],
    ['animation: false', {animation: false}]
  ])('should be drawn where a plugin moves it on every frame with %s', async function(_name, tooltipOptions) {
    const drawn = [];
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [1, 10]}]
      },
      options: {
        animation: {duration: 1000},
        plugins: {
          tooltip: tooltipOptions
        }
      },
      plugins: [{
        id: 'move',
        beforeTooltipDraw(_chart, {tooltip}) {
          Object.assign(tooltip, {x: 5, y: 6});
        },
        afterTooltipDraw(_chart, {tooltip}) {
          drawn.push([tooltip.x, tooltip.y].join());
        }
      }]
    });
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[0].getCenterPoint());

    chart.data.datasets[0].data = [10, 1];
    chart.update();
    const start = Date.now();
    drawn.length = 0;
    for (const ms of [250, 500, 750, 1500]) {
      Chart.animator._update(start + ms);
    }
    expect(drawn).toEqual(['5,6', '5,6', '5,6', '5,6']);
  });

  it.each([
    ['to the other side', {x: 90, y: 5}, {xAlign: 'right', yAlign: 'center'}],
    ['to the top', {x: 60, y: 10}, {xAlign: 'center', yAlign: 'top'}]
  ])('should place the box as an update does when its point has moved %s', async function(_name, to, alignment) {
    const chart = window.acquireChart({
      type: 'scatter',
      data: {
        datasets: [{data: [{x: 10, y: 5}]}]
      },
      options: {
        animation: {duration: 1000},
        interaction: {mode: 'nearest', intersect: false},
        scales: {
          x: {display: false, min: 0, max: 100},
          y: {display: false, min: 0, max: 10}
        },
        plugins: {
          tooltip: {animation: false, padding: 30}
        }
      }
    });
    const {tooltip} = chart;
    const placement = () => {
      const {x, y, xAlign, yAlign} = tooltip;
      return {x, y, xAlign, yAlign};
    };
    Chart.animator._update(Date.now() + 1500);
    await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[0].getCenterPoint());
    expect(placement()).toMatchObject({xAlign: 'left', yAlign: 'center'});

    chart.data.datasets[0].data[0] = to;
    chart.update();
    const start = Date.now();
    Chart.animator._update(start + 500);
    Chart.animator._update(start + 1500);
    const followed = placement();
    expect(followed).toMatchObject(alignment);

    tooltip.update();
    expect(followed).toEqual(placement());
  });

  it('Should avoid tooltip truncation in x axis if there is enough space to show tooltip without truncation', async function() {
    var chart = window.acquireChart({
      type: 'pie',
      data: {
        datasets: [{
          data: [
            50,
            50
          ],
          backgroundColor: [
            'rgb(255, 0, 0)',
            'rgb(0, 255, 0)'
          ],
          label: 'Dataset 1'
        }],
        labels: [
          'Red long tooltip text to avoid unnecessary loop steps',
          'Green long tooltip text to avoid unnecessary loop steps'
        ]
      },
      options: {
        responsive: true,
        animation: {
          // without this slice center point is calculated wrong
          animateRotate: false
        },
        plugins: {
          tooltip: {
            animation: false
          }
        }
      }
    });

    async function testSlice(slice, count) {
      var meta = chart.getDatasetMeta(0);
      var point = meta.data[slice].getCenterPoint();
      var tooltipPosition = meta.data[slice].tooltipPosition();

      async function recursive(left) {
        chart.config.data.labels[slice] = chart.config.data.labels[slice] + 'XX';
        chart.update();

        await triggerMouseEvent(chart, 'mouseout', point);
        await triggerMouseEvent(chart, 'mousemove', point);
        var tooltip = chart.tooltip;
        expect(tooltip.dataPoints.length).toBe(1);
        expect(tooltip.x).toBeGreaterThanOrEqual(0);
        if (tooltip.width <= chart.width) {
          expect(tooltip.x + tooltip.width).toBeLessThanOrEqual(chart.width);
        }
        expect(tooltip.caretX).toBeCloseToPixel(tooltipPosition.x);
        // if tooltip is longer than chart area then all tests done
        if (left === 0) {
          throw new Error('max iterations reached');
        }
        if (tooltip.width < chart.width) {
          await recursive(left - 1);
        }
      }

      await recursive(count);
    }

    // Trigger an event over top of the slice
    for (var slice = 0; slice < 2; slice++) {
      await testSlice(slice, 20);
    }
  });

  it('Should split newlines into separate lines in user callbacks', async function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            callbacks: {
              beforeTitle: function() {
                return 'beforeTitle\nnewline';
              },
              title: function() {
                return 'title\nnewline';
              },
              afterTitle: function() {
                return 'afterTitle\nnewline';
              },
              beforeBody: function() {
                return 'beforeBody\nnewline';
              },
              beforeLabel: function() {
                return 'beforeLabel\nnewline';
              },
              label: function() {
                return 'label';
              },
              afterLabel: function() {
                return 'afterLabel\nnewline';
              },
              afterBody: function() {
                return 'afterBody\nnewline';
              },
              beforeFooter: function() {
                return 'beforeFooter\nnewline';
              },
              footer: function() {
                return 'footer\nnewline';
              },
              afterFooter: function() {
                return 'afterFooter\nnewline';
              },
              labelTextColor: function() {
                return 'labelTextColor';
              }
            }
          }
        }
      }
    });

    // Trigger an event over top of the
    var meta = chart.getDatasetMeta(0);
    var point = meta.data[1];

    await triggerMouseEvent(chart, 'mousemove', point);

    // Check and see if tooltip was displayed
    var tooltip = chart.tooltip;
    var defaults = Chart.defaults;

    expect(tooltip.options.padding).toEqual(6);
    expect(tooltip.xAlign).toEqual('center');
    expect(tooltip.yAlign).toEqual('top');

    expect(tooltip.options.bodyFont).toEqualOptions({
      family: defaults.font.family,
      style: defaults.font.style,
      size: defaults.font.size,
    });

    expect(tooltip.options).toEqualOptions({
      bodyAlign: 'left',
      bodySpacing: 2,
    });

    expect(tooltip.options.titleFont).toEqualOptions({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    });

    expect(tooltip.options).toEqualOptions({
      titleAlign: 'left',
      titleSpacing: 2,
      titleMarginBottom: 6,
    });

    expect(tooltip.options.footerFont).toEqualOptions({
      family: defaults.font.family,
      weight: 'bold',
      size: defaults.font.size,
    });

    expect(tooltip.options).toEqualOptions({
      footerAlign: 'left',
      footerSpacing: 2,
      footerMarginTop: 6,
    });

    expect(tooltip.options).toEqualOptions({
      // Appearance
      caretSize: 5,
      caretPadding: 2,
      cornerRadius: 6,
      backgroundColor: 'rgba(0,0,0,0.8)',
      multiKeyBackground: '#fff',
    });

    expect(tooltip).toEqualOptions({
      opacity: 1,

      // Text
      title: ['beforeTitle', 'newline', 'title', 'newline', 'afterTitle', 'newline'],
      beforeBody: ['beforeBody', 'newline'],
      body: [{
        before: ['beforeLabel', 'newline'],
        lines: ['label'],
        after: ['afterLabel', 'newline']
      }, {
        before: ['beforeLabel', 'newline'],
        lines: ['label'],
        after: ['afterLabel', 'newline']
      }],
      afterBody: ['afterBody', 'newline'],
      footer: ['beforeFooter', 'newline', 'footer', 'newline', 'afterFooter', 'newline'],
      labelTextColors: ['labelTextColor', 'labelTextColor'],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor
      }, {
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor
      }]
    });
  });

  describe('text align', function() {
    var defaults = Chart.defaults;
    var makeView = function(title, body, footer) {
      const model = {
        // Positioning
        x: 100,
        y: 100,
        width: 100,
        height: 100,
        xAlign: 'left',
        yAlign: 'top',

        options: {
          setContext: () => model.options,
          enabled: true,

          padding: 5,

          // Body
          bodyFont: {
            family: defaults.font.family,
            style: defaults.font.style,
            size: defaults.font.size,
          },
          bodyColor: '#fff',
          bodyAlign: body,
          bodySpacing: 2,

          // Title
          titleFont: {
            family: defaults.font.family,
            weight: 'bold',
            size: defaults.font.size,
          },
          titleColor: '#fff',
          titleAlign: title,
          titleSpacing: 2,
          titleMarginBottom: 6,

          // Footer
          footerFont: {
            family: defaults.font.family,
            weight: 'bold',
            size: defaults.font.size,
          },
          footerColor: '#fff',
          footerAlign: footer,
          footerSpacing: 2,
          footerMarginTop: 6,

          // Appearance
          caretSize: 5,
          cornerRadius: 6,
          caretPadding: 2,
          borderColor: '#aaa',
          borderWidth: 1,
          backgroundColor: 'rgba(0,0,0,0.8)',
          multiKeyBackground: '#fff',
          displayColors: false

        },
        opacity: 1,

        // Text
        title: ['title'],
        beforeBody: [],
        body: [{
          before: [],
          lines: ['label'],
          after: []
        }],
        afterBody: [],
        footer: ['footer'],
        labelTextColors: ['#fff'],
        labelColors: [{
          borderColor: 'rgb(255, 0, 0)',
          backgroundColor: 'rgb(0, 255, 0)'
        }, {
          borderColor: 'rgb(0, 0, 255)',
          backgroundColor: 'rgb(0, 255, 255)'
        }]
      };
      return model;
    };
    var drawBody = [
      {name: 'save', args: []},
      {name: 'setFillStyle', args: ['rgba(0,0,0,0.8)']},
      {name: 'setStrokeStyle', args: ['#aaa']},
      {name: 'setLineWidth', args: [1]},
      {name: 'beginPath', args: []},
      {name: 'moveTo', args: [106, 100]},
      {name: 'lineTo', args: [106, 100]},
      {name: 'lineTo', args: [111, 95]},
      {name: 'lineTo', args: [116, 100]},
      {name: 'lineTo', args: [194, 100]},
      {name: 'quadraticCurveTo', args: [200, 100, 200, 106]},
      {name: 'lineTo', args: [200, 194]},
      {name: 'quadraticCurveTo', args: [200, 200, 194, 200]},
      {name: 'lineTo', args: [106, 200]},
      {name: 'quadraticCurveTo', args: [100, 200, 100, 194]},
      {name: 'lineTo', args: [100, 106]},
      {name: 'quadraticCurveTo', args: [100, 100, 106, 100]},
      {name: 'closePath', args: []},
      {name: 'fill', args: []},
      {name: 'stroke', args: []}
    ];

    var mockContext = window.createMockContext();
    var tooltip = new Tooltip({
      chart: {
        getContext: () => ({}),
        options: {
          plugins: {
            tooltip: {
              animation: false,
            }
          }
        }
      }
    });

    it('Should go left', function() {
      mockContext.resetCalls();
      Chart.helpers.merge(tooltip, makeView('left', 'left', 'left'));
      tooltip.draw(mockContext);

      expect(mockContext.getCalls()).toEqual(Array.prototype.concat(drawBody, [
        {name: 'setTextAlign', args: ['left']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['title', 105, 112.2]},
        {name: 'setTextAlign', args: ['left']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFont', args: ["normal 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'fillText', args: ['label', 105, 132.6]},
        {name: 'setTextAlign', args: ['left']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['footer', 105, 153]},
        {name: 'restore', args: []}
      ]));
    });

    it('Should go right', function() {
      mockContext.resetCalls();
      Chart.helpers.merge(tooltip, makeView('right', 'right', 'right'));
      tooltip.draw(mockContext);

      expect(mockContext.getCalls()).toEqual(Array.prototype.concat(drawBody, [
        {name: 'setTextAlign', args: ['right']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['title', 195, 112.2]},
        {name: 'setTextAlign', args: ['right']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFont', args: ["normal 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'fillText', args: ['label', 195, 132.6]},
        {name: 'setTextAlign', args: ['right']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['footer', 195, 153]},
        {name: 'restore', args: []}
      ]));
    });

    it('Should center', function() {
      mockContext.resetCalls();
      Chart.helpers.merge(tooltip, makeView('center', 'center', 'center'));
      tooltip.draw(mockContext);

      expect(mockContext.getCalls()).toEqual(Array.prototype.concat(drawBody, [
        {name: 'setTextAlign', args: ['center']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['title', 150, 112.2]},
        {name: 'setTextAlign', args: ['center']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFont', args: ["normal 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'fillText', args: ['label', 150, 132.6]},
        {name: 'setTextAlign', args: ['center']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['footer', 150, 153]},
        {name: 'restore', args: []}
      ]));
    });

    it('Should allow mixed', function() {
      mockContext.resetCalls();
      Chart.helpers.merge(tooltip, makeView('right', 'center', 'left'));
      tooltip.draw(mockContext);

      expect(mockContext.getCalls()).toEqual(Array.prototype.concat(drawBody, [
        {name: 'setTextAlign', args: ['right']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['title', 195, 112.2]},
        {name: 'setTextAlign', args: ['center']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFont', args: ["normal 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'fillText', args: ['label', 150, 132.6]},
        {name: 'setTextAlign', args: ['left']},
        {name: 'setTextBaseline', args: ['middle']},
        {name: 'setFillStyle', args: ['#fff']},
        {name: 'setFont', args: ["normal bold 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif"]},
        {name: 'fillText', args: ['footer', 105, 153]},
        {name: 'restore', args: []}
      ]));
    });

    it.each([
      {bodyAlign: 'center', boxPadding: 24},
      {bodyAlign: 'center', boxPadding: 24, rtl: true},
      {bodyAlign: 'center', boxPadding: 24, displayColors: false},
      {bodyAlign: 'left', boxPadding: 24},
      {bodyAlign: 'right', boxPadding: 24},
      {bodyAlign: 'center'},
      {bodyAlign: 'center', boxPadding: 24, padding: {left: 18, right: 2}},
      {bodyAlign: 'center', boxPadding: 24, rtl: true, padding: {left: 18, right: 2}}
    ])('should keep the padding and the color box beside the body text with %j', function(options) {
      const label = 'Revenue';
      const {ctx, tooltip: tip} = window.acquireChart({
        type: 'line',
        data: {labels: [''], datasets: [{data: [1]}]},
        options: {plugins: {tooltip: {...options, callbacks: {label: () => label}}}}
      });

      tip.setActiveElements([{datasetIndex: 0, index: 0}], {x: 0, y: 0});
      let left, right;
      const fillText = vi.spyOn(ctx, 'fillText').mockImplementation(function(text, x) {
        expect(text).toBe(label);
        expect(ctx.textAlign).toBe(options.bodyAlign);
        const width = ctx.measureText(text).width;
        const beforeX = {left: 0, center: width / 2, right: width}[options.bodyAlign];
        left = x - beforeX - tip.x;
        right = tip.width - left - width;
      });

      tip.draw(ctx);
      expect(fillText).toHaveBeenCalledTimes(1);

      const padding = options.padding || {left: 6, right: 6};
      const boxSpace = options.displayColors === false ? 0 : 12 + 2 + (options.boxPadding || 0);
      const [boxSide, otherSide] = options.rtl ? [right, left] : [left, right];
      expect(boxSide).toBeCloseTo(padding.left + boxSpace);
      expect(otherSide).toBeCloseTo(padding.right);
    });

    it('should center all lines inside unequal padding', function() {
      const {ctx, tooltip: tip} = window.acquireChart({
        type: 'line',
        data: {labels: [''], datasets: [{data: [1]}]},
        options: {plugins: {tooltip: {
          titleAlign: 'center',
          bodyAlign: 'center',
          footerAlign: 'center',
          displayColors: false,
          padding: {left: 18, right: 2},
          callbacks: {
            title: () => 'title',
            beforeBody: () => 'before',
            label: () => 'label',
            afterBody: () => 'after',
            footer: () => 'footer'
          }
        }}}
      });

      tip.setActiveElements([{datasetIndex: 0, index: 0}], {x: 0, y: 0});
      const fillText = vi.spyOn(ctx, 'fillText');
      tip.draw(ctx);

      expect(fillText).toHaveBeenCalledTimes(5);
      for (const [, x] of fillText.mock.calls) {
        expect(x - tip.x).toBeCloseTo((18 + tip.width - 2) / 2);
      }
    });
  });

  describe('active elements', function() {
    it('should set the active elements', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
      });

      const meta = chart.getDatasetMeta(0);
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], {x: 0, y: 0});
      expect(chart.tooltip.getActiveElements()[0].element).toBe(meta.data[0]);
    });

    it('should ignore active elements with an out-of-range index', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          labels: ['A', 'B'],
          datasets: [{data: [1, 2]}]
        }
      });
      const element = chart.getDatasetMeta(0).data[0];
      const outside = {datasetIndex: 0, index: 99};
      const position = {x: 0, y: 0};

      chart.tooltip.setActiveElements([outside, {datasetIndex: 0, index: 0}], position);
      chart.update();
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element}]);

      chart.tooltip.setActiveElements([outside], position);
      chart.update();
      expect(chart.tooltip.getActiveElements()).toEqual([]);
    });

    it('should not replace the user set active elements by event replay', async function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          events: ['pointerdown', 'pointerup']
        }
      });

      const meta = chart.getDatasetMeta(0);
      const point0 = meta.data[0];
      const point1 = meta.data[1];

      await triggerMouseEvent(chart, 'pointerdown', {x: point0.x, y: point0.y});
      expect(chart.tooltip.opacity).toBe(1);
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: point0}]);

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}]);
      chart.update();
      expect(chart.tooltip.opacity).toBe(1);
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 1, element: point1}]);

      chart.tooltip.setActiveElements([]);
      chart.update();
      expect(chart.tooltip.opacity).toBe(0);
      expect(chart.tooltip.getActiveElements().length).toBe(0);
    });

    it('should not change the active elements set by code on events outside chartArea, except for mouseout', async function() {
      var chart = acquireChart({
        type: 'line',
        data: {
          labels: ['A', 'B', 'C', 'D'],
          datasets: [{
            data: [10, 20, 30, 100]
          }],
        },
        options: {
          scales: {
            x: {display: false},
            y: {display: false}
          },
          layout: {
            padding: 5
          }
        }
      });

      var point = chart.getDatasetMeta(0).data[0];

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], {x: point.x, y: point.y});
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: point}]);

      await triggerMouseEvent(chart, 'mousemove', {x: 1, y: 1});
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: point}]);

      await triggerMouseEvent(chart, 'mouseout', {x: 1, y: 1});
      expect(chart.tooltip.getActiveElements()).toEqual([]);
    });

    it('should update active elements when datasets are removed and added', async function() {
      var dataset = {
        label: 'Dataset 1',
        data: [10, 20, 30],
        pointHoverBorderColor: 'rgb(255, 0, 0)',
        pointHoverBackgroundColor: 'rgb(0, 255, 0)'
      };
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [dataset],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          plugins: {
            tooltip: {
              mode: 'nearest',
              intersect: true
            }
          }
        }
      });

      var meta = chart.getDatasetMeta(0);
      var point = meta.data[1];
      var expectedPoint = expect.objectContaining({datasetIndex: 0, index: 1});

      await triggerMouseEvent(chart, 'mousemove', point);

      expect(chart.tooltip.getActiveElements()).toEqual([expectedPoint]);

      chart.data.datasets = [];
      chart.update();

      expect(chart.tooltip.getActiveElements()).toEqual([]);

      chart.data.datasets = [dataset];
      chart.update();

      expect(chart.tooltip.getActiveElements()).toEqual([expectedPoint]);
    });
  });

  it('should tolerate datasets removed on events outside chartArea', async function() {
    const dataset1 = {
      label: 'Dataset 1',
      data: [10, 20, 30],
    };
    const dataset2 = {
      label: 'Dataset 2',
      data: [10, 25, 35],
    };
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [dataset1, dataset2],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            intersect: false
          }
        }
      }
    });

    const meta = chart.getDatasetMeta(0);
    const point = meta.data[1];
    const expectedPoints = [expect.objectContaining({datasetIndex: 0, index: 1}), expect.objectContaining({datasetIndex: 1, index: 1})];

    chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}, {datasetIndex: 1, index: 1}], point);
    await triggerMouseEvent(chart, 'mousemove', {x: chart.chartArea.left - 5, y: point.y});

    expect(chart.tooltip.getActiveElements()).toEqual(expectedPoints);

    chart.data.datasets = [dataset1];
    chart.update();

    await triggerMouseEvent(chart, 'mousemove', {x: 2, y: 1});

    expect(chart.tooltip.getActiveElements()).toEqual([expectedPoints[0]]);
  });

  // https://github.com/chartjs/Chart.js/issues/12397
  it('should tolerate destroyed dataset controllers on events outside chartArea', async function() {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30]
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            intersect: false
          }
        }
      }
    });

    const point = chart.getDatasetMeta(0).data[1];

    chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}], point);
    expect(chart.tooltip.getActiveElements().length).toBe(1);

    // Detaching the canvas stops the chart, which destroys the dataset metas,
    // while the dataset itself is still in the data.
    chart._stop();

    await triggerMouseEvent(chart, 'mousemove', {x: 2, y: 1});
    expect(chart.tooltip.getActiveElements()).toEqual([]);
  });

  it('should tolerate elements removed on events outside chartArea', async function() {
    const dataset1 = {
      label: 'Dataset 1',
      data: [10, 20, 30],
    };
    const dataset2 = {
      label: 'Dataset 2',
      data: [10, 25, 35],
    };
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [dataset1, dataset2],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            mode: 'index',
            intersect: false
          }
        }
      }
    });

    const meta = chart.getDatasetMeta(0);
    const point = meta.data[1];
    const expectedPoints = [expect.objectContaining({datasetIndex: 0, index: 1}), expect.objectContaining({datasetIndex: 1, index: 1})];

    chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}, {datasetIndex: 1, index: 1}], point);
    await triggerMouseEvent(chart, 'mousemove', {x: chart.chartArea.left - 5, y: point.y});

    expect(chart.tooltip.getActiveElements()).toEqual(expectedPoints);

    dataset1.data = dataset1.data.slice(0, 1);
    chart.data.datasets = [dataset1];
    chart.update();

    await triggerMouseEvent(chart, 'mousemove', {x: 2, y: 1});

    expect(chart.tooltip.getActiveElements()).toEqual([]);
  });

  // https://github.com/chartjs/Chart.js/issues/11801
  describe('outside the chart area', function() {
    function acquirePie(legendOnHover) {
      return window.acquireChart({
        type: 'pie',
        data: {
          labels: ['Red', 'Green', 'Blue'],
          datasets: [{data: [1, 2, 3]}]
        },
        options: {
          plugins: {
            legend: {onHover: legendOnHover}
          }
        }
      });
    }

    function legendItemCenter(chart, index) {
      const hitBox = chart.legend.legendHitBoxes[index];
      return {x: hitBox.left + hitBox.width / 2, y: hitBox.top + hitBox.height / 2};
    }

    function sliceCenter(chart, index) {
      return chart.getDatasetMeta(0).data[index].getCenterPoint();
    }

    it('should end the tooltip and the hover the pointer started when the pointer moves onto the legend', async function() {
      const chart = acquirePie();
      const slice = chart.getDatasetMeta(0).data[0];

      await triggerMouseEvent(chart, 'mousemove', sliceCenter(chart, 0));
      expect(chart.tooltip.getActiveElements().length).toBe(1);
      expect(slice.active).toBe(true);

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 1));
      expect(chart.tooltip.getActiveElements()).toEqual([]);
      expect(chart.getActiveElements()).toEqual([]);
      expect(slice.active).toBe(false);

      await triggerMouseEvent(chart, 'mousemove', sliceCenter(chart, 0));
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: slice}]);
      expect(chart.tooltip.opacity).toBe(1);
    });

    it('should keep a tooltip that a legend onHover sets', async function() {
      const chart = acquirePie((e, item, legend) => {
        legend.chart.tooltip.setActiveElements([{datasetIndex: 0, index: item.index}], sliceCenter(legend.chart, item.index));
      });
      const slice = chart.getDatasetMeta(0).data[1];

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 1));
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 1, element: slice}]);

      // Another move over the same legend item.
      const center = legendItemCenter(chart, 1);
      await triggerMouseEvent(chart, 'mousemove', {x: center.x + 1, y: center.y});
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 1, element: slice}]);
    });

    it('should keep a tooltip that a legend onHover sets for the element the pointer had made active', async function() {
      const chart = acquirePie((e, item, legend) => {
        legend.chart.tooltip.setActiveElements([{datasetIndex: 0, index: item.index}], sliceCenter(legend.chart, item.index));
      });
      const slice = chart.getDatasetMeta(0).data[0];

      await triggerMouseEvent(chart, 'mousemove', sliceCenter(chart, 0));
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: slice}]);

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 0));
      expect(chart.tooltip.getActiveElements()).toEqual([{datasetIndex: 0, index: 0, element: slice}]);
      expect(chart.tooltip.opacity).toBe(1);
    });

    function expectNothingActive(chart) {
      expect(chart.getActiveElements()).toEqual([]);
      expect(chart.tooltip.getActiveElements()).toEqual([]);
      expect(chart.getDatasetMeta(0).data[0].active).toBe(false);
    }

    it('should end the elements set by code in both owners once the pointer has hovered them', async function() {
      const chart = acquirePie();
      const center = sliceCenter(chart, 0);

      chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], center);

      // The pointer hovers the same slice, moves within it, and the update replays the event.
      await triggerMouseEvent(chart, 'mousemove', center);
      await triggerMouseEvent(chart, 'mousemove', {x: center.x + 1, y: center.y});
      chart.update();

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expectNothingActive(chart);
    });

    it('should end the elements set by code when the pointer re-hovers them and leaves', async function() {
      const chart = acquirePie();
      const center = sliceCenter(chart, 0);

      chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], center);

      await triggerMouseEvent(chart, 'mousemove', center);
      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expectNothingActive(chart);
    });

    it('should end the pointer\'s elements that replaced the ones a chart onHover set', async function() {
      const chart = window.acquireChart({
        type: 'pie',
        data: {
          labels: ['Red', 'Green', 'Blue'],
          datasets: [{data: [1, 2, 3]}]
        },
        options: {
          onHover: (e, active, c) => c.setActiveElements([{datasetIndex: 0, index: 2}])
        }
      });

      await triggerMouseEvent(chart, 'mousemove', sliceCenter(chart, 0));
      expect(chart.getActiveElements().map(({index}) => index)).toEqual([0]);

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expect(chart.getActiveElements()).toEqual([]);
    });

    it.each([false, true])("should end the elements a chart onHover re-sets to the pointer's when the pointer leaves, also set in the tooltip: %s", async function(withTooltip) {
      const chart = window.acquireChart({
        type: 'pie',
        data: {
          labels: ['Red', 'Green', 'Blue'],
          datasets: [{data: [1, 2, 3]}]
        },
        options: {
          onHover: (e, elements, c) => {
            const items = elements.map(({datasetIndex, index}) => ({datasetIndex, index}));
            c.setActiveElements(items);
            if (withTooltip && items.length) {
              c.tooltip.setActiveElements(items, sliceCenter(c, items[0].index));
            }
          }
        }
      });

      await triggerMouseEvent(chart, 'mousemove', sliceCenter(chart, 0));
      expect(chart.getActiveElements().map(({index}) => index)).toEqual([0]);
      expect(chart.tooltip.getActiveElements().map(({index}) => index)).toEqual([0]);

      await triggerMouseEvent(chart, 'mousemove', {x: 1, y: 1});
      expectNothingActive(chart);
    });

    it('should keep the elements code sets over the pointer\'s when an update replays the pointer\'s event', async function() {
      const chart = acquirePie();
      const center = sliceCenter(chart, 0);

      await triggerMouseEvent(chart, 'mousemove', center);
      chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], center);
      chart.update();

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expect(chart.getActiveElements().map(({index}) => index)).toEqual([0]);
      expect(chart.tooltip.getActiveElements().map(({index}) => index)).toEqual([0]);
    });

    it.each(['chart', 'tooltip'])("should give the %s's elements to the pointer when a replay changes them", async function(owner) {
      const chart = window.acquireChart({
        type: 'pie',
        data: {
          labels: ['Red', 'Green', 'Blue'],
          datasets: [{data: [10, 1, 1]}]
        }
      });
      const slice = chart.getDatasetMeta(0).data[0];

      await triggerMouseEvent(chart, 'mousemove', slice.getCenterPoint());
      expect(chart.getActiveElements().map(({index}) => index)).toEqual([0]);

      // Code sets the slice the pointer already made active: equal, so nothing else changes.
      if (owner === 'chart') {
        chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      } else {
        chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], chart.tooltip._eventPosition);
      }

      // The replayed event now finds another slice under the pointer.
      chart.data.datasets[0].data = [1, 1, 10];
      chart.update('none');
      expect(chart.getActiveElements().map(({index}) => index)).not.toEqual([0]);

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expect(chart.getActiveElements()).toEqual([]);
      expect(chart.tooltip.getActiveElements()).toEqual([]);
    });

    it('should drop a tooltip element set by code whose data item is removed', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c', 'd', 'e', 'f'],
          datasets: [{data: [1, 2, 3, 4, 5, 6]}]
        }
      });
      const point = chart.getDatasetMeta(0).data[5];

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 5}], point);
      expect(chart.tooltip.opacity).toBe(1);

      chart.data.datasets[0].data.pop();
      expect(() => chart.update()).not.toThrow();

      expect(chart.tooltip.getActiveElements()).toEqual([]);
      expect(chart.tooltip.opacity).toBe(0);
    });

    it.each(['pointer', 'code'])('should not build a disabled tooltip when the update drops some of the elements the %s set', async function(source) {
      // Plain functions: the options resolver cannot wrap a vi.fn.
      const calls = {title: 0, label: 0};
      const title = () => {
        calls.title++;
        return 'title';
      };
      const label = () => {
        calls.label++;
        return 'label';
      };
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data: [1, 2, 3]}, {data: [3, 2, 1]}]
        },
        options: {
          plugins: {
            tooltip: {enabled: false, mode: 'index', intersect: false, callbacks: {title, label}}
          }
        }
      });
      const point = chart.getDatasetMeta(0).data[1];

      if (source === 'pointer') {
        await triggerMouseEvent(chart, 'mousemove', point);
      } else {
        chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}, {datasetIndex: 1, index: 1}], point);
      }
      expect(chart.tooltip.getActiveElements().length).toBe(2);
      calls.title = calls.label = 0;

      chart.hide(0);

      expect(calls).toEqual({title: 0, label: 0});
      expect(chart.tooltip.getActiveElements().map(({datasetIndex}) => datasetIndex)).toEqual([1]);
    });

    it('should tell an external tooltip when the update drops its elements', function() {
      const opacities = [];
      const chart = window.acquireChart({
        type: 'pie',
        data: {
          labels: ['Red', 'Green', 'Blue'],
          datasets: [{data: [1, 2, 3]}]
        },
        options: {
          plugins: {
            tooltip: {enabled: false, external: ({tooltip}) => opacities.push(tooltip.opacity)}
          }
        }
      });
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}], sliceCenter(chart, 1));
      opacities.length = 0;

      chart.toggleDataVisibility(1);
      chart.update();

      expect(chart.tooltip.getActiveElements()).toEqual([]);
      expect(opacities).toEqual([0]);
    });

    it('should lay out the tooltip at update only when the update drops some of its elements', function() {
      const chart = acquirePie();
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}], sliceCenter(chart, 1));
      const update = vi.spyOn(chart.tooltip, 'update');

      chart.update();
      expect(update).not.toHaveBeenCalled();

      chart.toggleDataVisibility(1);
      chart.update();
      expect(update).toHaveBeenCalledTimes(1);
    });

    it('should drop a tooltip element set by code whose data is hidden', function() {
      const chart = window.acquireChart({
        type: 'doughnut',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data: [1, 2, 3]}]
        }
      });

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 1}], sliceCenter(chart, 1));
      expect(chart.tooltip.opacity).toBe(1);

      chart.toggleDataVisibility(1);
      expect(() => chart.update()).not.toThrow();

      expect(chart.tooltip.getActiveElements()).toEqual([]);
      expect(chart.tooltip.opacity).toBe(0);
    });

    it('should keep the elements set by code after an event outside the chart area filters them', async function() {
      const chart = acquirePie();
      const items = [{datasetIndex: 0, index: 0}, {datasetIndex: 0, index: 1}];

      chart.setActiveElements(items);
      chart.tooltip.setActiveElements(items, sliceCenter(chart, 1));
      // Hidden without an update: the next event outside the chart area filters it out.
      chart.toggleDataVisibility(0);

      const center = legendItemCenter(chart, 2);
      await triggerMouseEvent(chart, 'mousemove', center);
      await triggerMouseEvent(chart, 'mousemove', {x: center.x + 1, y: center.y});

      expect(chart.getActiveElements().map(({index}) => index)).toEqual([1]);
      expect(chart.tooltip.getActiveElements().map(({index}) => index)).toEqual([1]);
    });

    it('should leave out hidden data from the elements set by code', async function() {
      const chart = acquirePie();

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}, {datasetIndex: 0, index: 1}], sliceCenter(chart, 0));
      chart.toggleDataVisibility(0);
      chart.update();

      await triggerMouseEvent(chart, 'mousemove', legendItemCenter(chart, 2));
      expect(chart.tooltip.getActiveElements().map(({index}) => index)).toEqual([1]);
    });
  });

  describe('events', function() {
    it('should not be called on events not in plugin events array', async function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            label: 'Dataset 1',
            data: [10, 20, 30],
            pointHoverBorderColor: 'rgb(255, 0, 0)',
            pointHoverBackgroundColor: 'rgb(0, 255, 0)'
          }],
          labels: ['Point 1', 'Point 2', 'Point 3']
        },
        options: {
          plugins: {
            tooltip: {
              events: ['click']
            }
          }
        }
      });

      const meta = chart.getDatasetMeta(0);
      const point = meta.data[1];

      await triggerMouseEvent(chart, 'mousemove', point);
      expect(chart.tooltip.opacity).toEqual(0);
      await triggerMouseEvent(chart, 'click', point);
      expect(chart.tooltip.opacity).toEqual(1);
    });
  });

  it('should use default callback if user callback returns undefined', async() => {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          label: 'Dataset 1',
          data: [10, 20, 30],
          pointHoverBorderColor: 'rgb(255, 0, 0)',
          pointHoverBackgroundColor: 'rgb(0, 255, 0)'
        }, {
          label: 'Dataset 2',
          data: [40, 40, 40],
          pointHoverBorderColor: 'rgb(0, 0, 255)',
          pointHoverBackgroundColor: 'rgb(0, 255, 255)'
        }],
        labels: ['Point 1', 'Point 2', 'Point 3']
      },
      options: {
        plugins: {
          tooltip: {
            callbacks: {
              beforeTitle() {
                return undefined;
              },
              title() {
                return undefined;
              },
              afterTitle() {
                return undefined;
              },
              beforeBody() {
                return undefined;
              },
              beforeLabel() {
                return undefined;
              },
              label() {
                return undefined;
              },
              afterLabel() {
                return undefined;
              },
              afterBody() {
                return undefined;
              },
              beforeFooter() {
                return undefined;
              },
              footer() {
                return undefined;
              },
              afterFooter() {
                return undefined;
              },
              labelTextColor() {
                return undefined;
              },
              labelPointStyle() {
                return undefined;
              }
            }
          }
        }
      }
    });
    const {defaults} = Chart;
    const {tooltip} = chart;
    const point = chart.getDatasetMeta(0).data[0];

    await triggerMouseEvent(chart, 'mousemove', point);

    expect(tooltip).toEqual(expect.objectContaining({
      opacity: 1,

      // Text
      title: ['Point 1'],
      beforeBody: [],
      body: [{
        before: [],
        lines: ['Dataset 1: 10'],
        after: []
      }],
      afterBody: [],
      footer: [],
      labelTextColors: ['#fff'],
      labelColors: [{
        borderColor: defaults.borderColor,
        backgroundColor: defaults.backgroundColor,
        borderWidth: 1,
        borderDash: undefined,
        borderDashOffset: undefined,
        borderRadius: 0,
      }],
      labelPointStyles: [{
        pointStyle: 'circle',
        rotation: 0
      }]
    }));
  });
});
