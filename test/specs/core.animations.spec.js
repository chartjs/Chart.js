describe('Chart.animations', function() {
  it('should override property collection with property', function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {
      collection1: {
        properties: ['property1', 'property2'],
        duration: 1000
      },
      property2: {
        duration: 2000
      }
    });
    expect(anims._properties.get('property1')).toEqual(expect.objectContaining({duration: 1000}));
    expect(anims._properties.get('property2')).toEqual(expect.objectContaining({duration: 2000}));
  });

  it('should ignore duplicate definitions from collections', function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {
      collection1: {
        properties: ['property1'],
        duration: 1000
      },
      collection2: {
        properties: ['property1', 'property2'],
        duration: 2000
      }
    });
    expect(anims._properties.get('property1')).toEqual(expect.objectContaining({duration: 1000}));
    expect(anims._properties.get('property2')).toEqual(expect.objectContaining({duration: 2000}));
  });

  it('should not animate undefined options key', function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {value: {duration: 100}, option: {duration: 200}});
    const target = {
      value: 1,
      options: {
        option: 2
      }
    };
    expect(anims.update(target, {
      options: undefined
    })).toBeUndefined();
  });

  it('should assign options directly, if target does not have previous options', function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {option: {duration: 200}});
    const target = {};
    expect(anims.update(target, {options: {option: 1}})).toBeUndefined();
  });

  it('should clone the target options, if those are shared and new options are not', function() {
    const chart = {options: {}};
    const anims = new Chart.Animations(chart, {option: {duration: 200}});
    const options = {option: 0, $shared: true};
    const target = {options};
    expect(anims.update(target, {options: {option: 1}})).toBe(true);
    expect(target.options.$shared).not.toBe(true);
    expect(target.options !== options).toBe(true);
  });

  it('should assign shared options to target after animations complete', async function() {
    let done;
    const complete = new Promise((resolve) => {
      done = resolve;
    });
    const chart = {
      draw: function() {},
      options: {}
    };
    const anims = new Chart.Animations(chart, {value: {duration: 100}, option: {duration: 200}});

    const target = {
      value: 1,
      options: {
        option: 2
      }
    };
    const sharedOpts = {option: 10, $shared: true};

    expect(anims.update(target, {
      options: sharedOpts
    })).toBe(true);

    expect(target.options !== sharedOpts).toBe(true);

    Chart.animator.start(chart);

    setTimeout(function() {
      expect(Chart.animator.running(chart)).toBe(false);
      expect(target.options === sharedOpts).toBe(true);

      Chart.animator.remove(chart);
      done();
    }, 300);
    await complete;
  });

  it('should not assign shared options to target when animations are cancelled', async function() {
    let done;
    const complete = new Promise((resolve) => {
      done = resolve;
    });
    const chart = {
      draw: function() {},
      options: {}
    };
    const anims = new Chart.Animations(chart, {value: {duration: 100}, option: {duration: 200}});

    const target = {
      value: 1,
      options: {
        option: 2
      }
    };
    const sharedOpts = {option: 10, $shared: true};

    expect(anims.update(target, {
      options: sharedOpts
    })).toBe(true);

    expect(target.options !== sharedOpts).toBe(true);

    Chart.animator.start(chart);

    setTimeout(function() {
      expect(Chart.animator.running(chart)).toBe(true);
      Chart.animator.stop(chart);
      expect(Chart.animator.running(chart)).toBe(false);

      setTimeout(function() {
        expect(target.options === sharedOpts).toBe(false);

        Chart.animator.remove(chart);
        done();
      }, 250);
    }, 50);
    await complete;
  });

  it('should assign final shared options to target after animations complete', async function() {
    let done;
    const complete = new Promise((resolve) => {
      done = resolve;
    });
    const chart = {
      draw: function() {},
      options: {}
    };
    const anims = new Chart.Animations(chart, {value: {duration: 100}, option: {duration: 200}});

    const origOpts = {option: 2};
    const target = {
      value: 1,
      options: origOpts
    };
    const sharedOpts = {option: 10, $shared: true};
    const sharedOpts2 = {option: 20, $shared: true};

    expect(anims.update(target, {
      options: sharedOpts
    })).toBe(true);

    expect(target.options !== sharedOpts).toBe(true);

    Chart.animator.start(chart);

    setTimeout(function() {
      expect(Chart.animator.running(chart)).toBe(true);

      expect(target.options === origOpts).toBe(true);

      expect(anims.update(target, {
        options: sharedOpts2
      })).toBeUndefined();

      expect(target.options === origOpts).toBe(true);

      setTimeout(function() {
        expect(target.options === sharedOpts2).toBe(true);

        Chart.animator.remove(chart);
        done();
      }, 250);
    }, 50);
    await complete;
  });

  it('should start the animations of all datasets at the same time in a chart update', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [1, 2]}, {data: [3, 4]}, {data: [5, 6]}]
      },
      options: {
        animation: {duration: 1000},
        scales: {y: {min: 0, max: 20}}
      }
    });
    chart.stop();

    // Each reading is later than the one before, as when updating a large dataset takes a while.
    let now = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 100));

    const starts = () => chart.data.datasets.map((dataset, i) => chart.getDatasetMeta(i).data[0].$animations.y._start);

    chart.data.datasets.forEach((dataset) => (dataset.data = [7, 8]));
    chart.update();
    const first = starts();
    expect(new Set(first).size).toBe(1);

    // The next update restarts the running animations at its own time.
    chart.data.datasets.forEach((dataset) => (dataset.data = [9, 10]));
    chart.update();
    const second = starts();
    expect(new Set(second).size).toBe(1);
    expect(second[0]).toBeGreaterThan(first[0]);

    // Outside an update, such as on hover, the current time is used again.
    const before = now;
    const element = chart.getDatasetMeta(0).data[1];
    chart.getDatasetMeta(0).controller.updateElement(element, 1, {width: element.width + 10}, 'active');
    expect(element.$animations.width._start).toBeGreaterThan(before);
  });

  it('should preserve a dataset animation delay relative to the shared start', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}, {data: [2], animation: {delay: 500}}]},
      options: {animation: {duration: 1000}, scales: {y: {min: 0, max: 20}}}
    });
    chart.stop();
    let now = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 100));
    chart.data.datasets.forEach(dataset => (dataset.data = [7]));
    chart.update();

    const [first, second] = [0, 1].map(i => chart.getDatasetMeta(i).data[0].$animations.y);
    expect(second._start - first._start).toBe(500);
  });

  it('should use the current time outside an update even if a dataset hook throws', function() {
    let fail = false;
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}]},
      options: {animation: {duration: 1000}},
      plugins: [{id: 'throw-in-update', beforeDatasetUpdate() {
        if (fail) {
          throw new Error('dataset hook failed');
        }
      }}]
    });
    chart.stop();
    let now = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    fail = true;
    expect(() => chart.update()).toThrow('dataset hook failed');
    now += 500;
    const element = chart.getDatasetMeta(0).data[0];
    chart.getDatasetMeta(0).controller.updateElement(element, 0, {width: element.width + 10}, 'active');
    expect(element.$animations.width._start).toBe(now);
  });

  it('should report full progress when the datasets are slow to update', function() {
    let now = Date.now();
    let cost = 0;
    let progress;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}, {data: [2]}]},
      options: {animation: false, scales: {y: {min: 0, max: 20}}},
      plugins: [{id: 'slow-update', afterDatasetUpdate() {
        now += cost;
      }}]
    });
    chart.options.animation = {duration: 400, onProgress: event => (progress = event)};
    const start = now;
    cost = 100;
    chart.data.datasets.forEach(dataset => (dataset.data = [7]));
    chart.update();

    // The animations end 400 ms from the shared start, not from the end of the update.
    Chart.animator._update(start + 400);
    expect(progress.currentStep).toBe(progress.numSteps);
  });

  it('should keep advancing when updated again while animating', function() {
    let now = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [0]}]},
      options: {animation: {duration: 1000, easing: 'linear'}, scales: {y: {min: 0, max: 20}}},
      plugins: [{id: 'slow-update', afterDatasetUpdate() {
        now += 30;
      }}]
    });
    chart.stop();
    const bar = chart.getDatasetMeta(0).data[0];
    const from = bar.y;
    chart.data.datasets[0].data = [20];
    for (let i = 0; i < 10; i++) {
      chart.update();
      Chart.animator._update(now);
    }
    const moved = (from - bar.y) / (from - chart.scales.y.getPixelForValue(20));
    expect(moved).toBeGreaterThan(0.2);
  });

  it('should fade in all datasets shown before the first frame', function() {
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    const chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b'],
        datasets: [
          {data: [1, 2], borderColor: 'red', hidden: true},
          {data: [2, 1], borderColor: 'blue', hidden: true}
        ]
      },
      options: {animation: {duration: 1000, easing: 'linear'}}
    });
    chart.stop();

    chart.show(0);
    chart.show(1);
    Chart.animator._update(now + 500);

    expect(chart.getDatasetMeta(0).dataset.options.borderColor).toBe('#FF000080');
    expect(chart.getDatasetMeta(1).dataset.options.borderColor).toBe('#0000FF80');
  });

  it('should finish the fade before hiding the dataset after a slow update', function() {
    let now = Date.now();
    let cost = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1], backgroundColor: 'red'}]},
      options: {animation: {duration: 400, easing: 'linear'}},
      plugins: [{id: 'slow-update', afterDatasetUpdate() {
        now += cost;
      }}]
    });
    chart.stop();
    const meta = chart.getDatasetMeta(0);
    const start = now;
    cost = 200;
    chart.hide(0);
    Chart.animator._update(start + 399);
    expect(meta.visible).toBeTruthy();
    Chart.animator._update(start + 400);
    expect(meta.visible).toBe(false);
    expect(meta.data[0].options.backgroundColor).toBe('transparent');
  });

  describe('with replaced animation defaults', function() {
    const animationDefaults = Chart.defaults.animation;

    afterEach(function() {
      Chart.defaults.animation = animationDefaults;
    });

    it('should animate the hover color of a bar', function() {
      Chart.defaults.animation = {duration: 350};
      const now = Date.now();
      vi.spyOn(Date, 'now').mockReturnValue(now);
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1], backgroundColor: '#ff0000'}]},
        options: {animation: {}}
      });
      chart.stop();
      chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      chart.update('active');
      // Halfway, where the color is interpolated, then past the end
      Chart.animator._update(now + 200);
      Chart.animator._update(now + 1000);
      expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe(Chart.helpers.getHoverColor('#ff0000'));
    });

    it('should show the tooltip at once when the defaults are false', function() {
      Chart.defaults.animation = false;
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1]}]},
        options: {animation: {onComplete() {}}}
      });
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}], {x: 0, y: 0});
      chart.update();
      expect(chart.tooltip.opacity).toBe(1);
    });

    it('should resolve the scriptable options of a chart for each element', function() {
      Chart.defaults.animation = {duration: 400};
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
        options: {animation: {}, animations: {numbers: {delay: (ctx) => ctx.dataIndex * 100}}}
      });
      const controller = chart.getDatasetMeta(0).controller;
      expect(controller._resolveAnimations(0, 'default')._properties.get('y').delay).toBe(0);
      expect(controller._resolveAnimations(1, 'default')._properties.get('y').delay).toBe(100);
    });

    it('should fade in the colors of a shown dataset from transparent', function() {
      Chart.defaults.animation = {duration: 400};
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1]}]},
        options: {animation: {}}
      });
      const controller = chart.getDatasetMeta(0).controller;
      expect(controller._resolveAnimations(0, 'show')._properties.get('backgroundColor').from).toBe('transparent');
    });
  });
});
