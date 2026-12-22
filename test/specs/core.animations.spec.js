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

  it('should exclude time spent updating datasets from animation progress', function() {
    let now = Date.now();
    let slow = false;
    let progress;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}, {data: [2]}]},
      options: {
        animation: false,
        scales: {y: {min: 0, max: 20}}
      },
      plugins: [{id: 'slow-update', beforeDatasetUpdate() {
        if (slow) {
          now += 300;
        }
      }}]
    });
    chart.options.animation = {duration: 400, onProgress: event => (progress = event)};
    slow = true;
    chart.data.datasets.forEach(dataset => (dataset.data = [7]));
    chart.update();

    const first = chart.getDatasetMeta(0).data[0].$animations.y;
    const second = chart.getDatasetMeta(1).data[0].$animations.y;
    expect(first._start).toBe(now);
    expect(second._start).toBe(now);
    Chart.animator._update(now);
    expect(first.active()).toBe(true);
    expect(progress.currentStep).toBe(0);
    Chart.animator._update(now + 400);
    expect(progress.currentStep).toBe(progress.numSteps);
    expect(first.active()).toBe(false);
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

  it('should settle a nested chart update once, after the outer dataset update', function() {
    let now = Date.now();
    let nest = false;
    let progress;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}, {data: [2]}]},
      options: {animation: false, scales: {y: {min: 0, max: 20}}},
      plugins: [{id: 'nested-update', afterDatasetUpdate(c, {index}) {
        if (nest && index === 0) {
          nest = false;
          now += 100;
          c.update();
          now += 100;
        }
      }}]
    });
    chart.options.animation = {duration: 400, onProgress: event => (progress = event)};
    chart.data.datasets.forEach(dataset => (dataset.data = [7]));
    nest = true;
    chart.update();

    const [first, second] = [0, 1].map(i => chart.getDatasetMeta(i).data[0].$animations.y);
    expect(first._start).toBe(now);
    expect(second._start).toBe(now);
    Chart.animator._update(now);
    expect(progress.currentStep).toBe(0);
  });

  it('should not reach full progress before a slow retargeted animation finishes', function() {
    let now = Date.now();
    let cost = 0;
    let progress;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}]},
      options: {animation: false, scales: {y: {min: 0, max: 20}}},
      plugins: [{id: 'slow-retarget', beforeDatasetUpdate() {
        now += cost;
      }}]
    });
    chart.options.animation = {duration: 400, onProgress: event => (progress = event)};
    chart.data.datasets[0].data = [4];
    chart.update();
    now += 100;
    Chart.animator._update(now);
    expect(progress.currentStep).toBe(100);
    cost = 600;
    chart.data.datasets[0].data = [7];
    chart.update();
    const y = chart.getDatasetMeta(0).data[0].$animations.y;
    expect(y._start).toBe(now);
    Chart.animator._update(now);
    expect(progress.currentStep).toBe(100);
    expect(progress.currentStep).toBeLessThan(progress.numSteps);
    Chart.animator._update(now + 400);
    expect(y.active()).toBe(false);
    expect(progress.currentStep).toBe(progress.numSteps);
  });

  it('should not postpone a delayed animation in a dataset that skips the update', function() {
    let now = Date.now();
    let updating = false;
    let progress;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [1]}, {data: [2], animation: {delay: 1000}}]},
      options: {animation: false, scales: {y: {min: 0, max: 20}}},
      plugins: [{id: 'skip-second', beforeDatasetUpdate(c, {index}) {
        if (updating) {
          if (index === 1) {
            return false;
          }
          now += 600;
        }
      }}]
    });
    chart.options.animation = {duration: 400, onProgress: event => (progress = event)};
    chart.data.datasets.forEach(dataset => (dataset.data = [7]));
    chart.update();
    const untouched = chart.getDatasetMeta(1).data[0].$animations.y;
    const delayedStart = untouched._start;
    now += 100;
    Chart.animator._update(now);
    updating = true;
    chart.data.datasets[0].data = [4];
    chart.update();
    expect(untouched._start).toBe(delayedStart);
    Chart.animator._update(now + 400);
    expect(untouched.active()).toBe(true);
    expect(progress.currentStep).toBeLessThan(progress.numSteps);
    Chart.animator._update(delayedStart + 400);
    expect(untouched.active()).toBe(false);
    expect(progress.currentStep).toBe(progress.numSteps);
  });
});
