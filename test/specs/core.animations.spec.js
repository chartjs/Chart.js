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

  describe('nested properties', function() {
    let animationChart;

    beforeEach(() => {
      animationChart = {};
    });

    afterEach(() => {
      Chart.animator.remove(animationChart);
    });

    function tickTo(fraction) {
      for (const animation of Chart.animator._getAnims(animationChart).items) {
        if (animation.active()) {
          animation.tick(animation._start + animation._duration * fraction);
        }
      }
    }

    it('should animate a property of an inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0}};

      expect(anims.update(target, {level: {value: 100}})).toBe(true);

      tickTo(0.5);
      expect(target.level.value).toBeGreaterThan(0);
      expect(target.level.value).toBeLessThan(100);
      tickTo(1);
      expect(target.level.value).toBe(100);
    });

    it('should animate several properties of the same inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value1', 'level.value2'], type: 'number', duration: 500}});
      const target = {level: {value1: 0, value2: 0}};

      expect(anims.update(target, {level: {value1: 100, value2: 100}})).toBe(true);

      tickTo(0.5);
      expect(target.level.value1).toBeGreaterThan(0);
      expect(target.level.value1).toBeLessThan(100);
      expect(target.level.value2).toBeGreaterThan(0);
      expect(target.level.value2).toBeLessThan(100);
      tickTo(1);
      expect(target.level.value1).toBe(100);
      expect(target.level.value2).toBe(100);
    });

    it('should animate a property two levels deep', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level1.level2.value'], type: 'number', duration: 500}});
      const target = {level1: {level2: {value: 0}}};

      expect(anims.update(target, {level1: {level2: {value: 100}}})).toBe(true);

      tickTo(0.5);
      expect(target.level1.level2.value).toBeGreaterThan(0);
      expect(target.level1.level2.value).toBeLessThan(100);
      tickTo(1);
      expect(target.level1.level2.value).toBe(100);
    });

    it('should animate several properties of the same inner object two levels deep', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level1.level2.a', 'level1.level2.b'], type: 'number', duration: 500}});
      const target = {level1: {level2: {a: 0, b: 0}}};

      anims.update(target, {level1: {level2: {a: 100, b: 100}}});

      tickTo(0.5);
      expect(target.level1.level2.a).toBeGreaterThan(0);
      expect(target.level1.level2.a).toBeLessThan(100);
      expect(target.level1.level2.b).toBeGreaterThan(0);
      expect(target.level1.level2.b).toBeLessThan(100);
      tickTo(1);
      expect(target.level1.level2).toEqual({a: 100, b: 100});
    });

    it('should animate a property of an inner object of the options', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {options: {level: {value: 0}}};

      expect(anims.update(target, {options: {level: {value: 100}}})).toBe(true);

      tickTo(0.5);
      expect(target.options.level.value).toBeGreaterThan(0);
      expect(target.options.level.value).toBeLessThan(100);
      tickTo(1);
      expect(target.options.level.value).toBe(100);
    });

    it('should not animate when the inner object is not an object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBeUndefined();
    });

    it('should not animate when the target has no inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {foo: 0};

      expect(anims.update(target, {foo: 100})).toBeUndefined();
    });

    it('should not take a path with an empty part', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['.value', 'value.', 'value..end'], type: 'number'}});
      expect(anims._pathProperties.size).toBe(0);
    });

    it('should not take a key with an escaped dot for a path', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level\\.value'], type: 'number'}});
      expect(anims._pathProperties.size).toBe(0);
    });

    it('should unescape the dots in the parts of a path', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['my\\.level.value'], type: 'number', duration: 500}});
      const target = {'my.level': {value: 0}};

      expect(anims.update(target, {'my.level': {value: 100}})).toBe(true);
      tickTo(1);
      expect(target['my.level'].value).toBe(100);
    });

    it('should still animate a key that has a dot in it', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {'level.value': 0};

      expect(anims.update(target, {'level.value': 100})).toBe(true);
      tickTo(1);
      expect(target['level.value']).toBe(100);
    });

    it('should animate a literal key and the corresponding nested path independently', function() {
      const anims = new Chart.Animations(animationChart, {
        value: {properties: ['level.value'], type: 'number', duration: 500}
      });
      const target = {level: {value: 0}, 'level.value': 0};

      anims.update(target, {level: {value: 50}, 'level.value': 100});
      tickTo(1);

      expect(target['level.value']).toBe(100);
      expect(target.level).toEqual({value: 50});
    });

    it('should not register a path twice when configured again', function() {
      const config = {value: {properties: ['level.value'], type: 'number', duration: 500}};
      const anims = new Chart.Animations(animationChart, config);
      anims.configure(config);
      expect(anims._pathProperties.get('level').length).toBe(1);
    });

    it('should update the properties of the inner object that are not animated', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0, name: 'a'}};

      expect(anims.update(target, {level: {value: 100, name: 'b'}})).toBe(true);

      expect(target.level.name).toBe('b');
      tickTo(1);
      expect(target.level).toEqual({value: 100, name: 'b'});
    });

    it('should assign the new value when the inner object is not an object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBeUndefined();
      expect(target.level).toBe(100);
    });

    it('should assign the new inner object when the target has none', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {};
      const level = {value: 100};

      anims.update(target, {level});
      tickTo(1);
      expect(target.level).toEqual({value: 100});
    });

    it('should start from the new value when the inner object had none', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {}};

      anims.update(target, {level: {value: 100}});
      expect(target.level.value).toBe(100);
    });

    it('should assign the new inner object when its property is not animated', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 0}});
      const target = {level: {value: 0}};
      const level = {value: 100};

      expect(anims.update(target, {level})).toBeUndefined();
      expect(target.level).toBe(level);
    });

    it('should not write into the old or the new inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const oldInner = Object.freeze({value: 0});
      const oldLevel = Object.freeze({inner: oldInner});
      const newInner = Object.freeze({value: 100});
      const newLevel = Object.freeze({inner: newInner});
      const target = {level: oldLevel};

      expect(anims.update(target, {level: newLevel})).toBe(true);
      tickTo(0.5);

      expect(target.level.inner.value).toBeGreaterThan(0);
      expect(target.level.inner.value).toBeLessThan(100);
      expect(oldInner.value).toBe(0);
      expect(newInner.value).toBe(100);
      tickTo(1);
      expect(target.level.inner.value).toBe(100);
    });

    it('should carry a running animation over to the next inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: {value: 0, name: 'a'}};

      anims.update(target, {level: {value: 100, name: 'b'}});
      tickTo(0.5);
      const halfway = target.level.value;
      expect(halfway).toBeCloseTo(50, 0);

      expect(anims.update(target, {level: {value: 200, name: 'c'}})).toBeUndefined();
      expect(target.level.name).toBe('c');
      expect(target.level.value).toBe(halfway);
      tickTo(0.5);
      expect(target.level.value).toBeGreaterThan(halfway);
      expect(target.level.value).toBeLessThan(200);
      tickTo(1);
      expect(target.level).toEqual({value: 200, name: 'c'});
    });

    it('should keep a running animation going when the next update does not animate it', function() {
      const properties = ['level.value'];
      const animated = new Chart.Animations(animationChart, {value: {properties, type: 'number', easing: 'linear', duration: 500}});
      const direct = new Chart.Animations(animationChart, {value: {properties, type: 'number', duration: 0}});
      const target = {level: {value: 0}};

      animated.update(target, {level: {value: 100}});
      tickTo(0.5);
      const halfway = target.level.value;

      direct.update(target, {level: {value: 200}});
      expect(target.level.value).toBe(halfway);
      tickTo(1);
      expect(target.level.value).toBe(200);
    });

    it('should cancel the running animation when the inner object is replaced by a value', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0}};

      anims.update(target, {level: {value: 100}});
      const animation = Chart.animator._getAnims(animationChart).items[0];
      anims.update(target, {level: 5});

      expect(animation.active()).toBe(false);
      expect(target.level).toBe(5);
    });

    it('should cancel the running animation when the path is gone from the inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: {inner: {value: 0}}};
      const level = {};

      anims.update(target, {level: {inner: {value: 100}}});
      const animation = Chart.animator._getAnims(animationChart).items[0];
      anims.update(target, {level});

      expect(animation.active()).toBe(false);
      expect(target.level).toBe(level);
    });

    it('should cancel a running animation when its destination omits the leaf property', function() {
      const anims = new Chart.Animations(animationChart, {
        value: {properties: ['level.value'], type: 'number', duration: 500}
      });
      const target = {level: {value: 0}};

      anims.update(target, {level: {value: 100}});
      tickTo(0.5);
      const animation = Chart.animator._getAnims(animationChart).items[0];
      anims.update(target, {level: {other: 10}});
      tickTo(1);

      expect(animation.active()).toBe(false);
      expect(target.level).toEqual({other: 10});
    });

    it('should cancel a looping path when the next update no longer configures it', function() {
      const animated = new Chart.Animations(animationChart, {
        value: {properties: ['level.value'], type: 'number', duration: 500, loop: true}
      });
      const direct = new Chart.Animations(animationChart);
      const target = {level: {value: 0}};

      animated.update(target, {level: {value: 100}});
      const animation = Chart.animator._getAnims(animationChart).items[0];
      direct.update(target, {level: 30});

      expect(animation.active()).toBe(false);
      expect(target.level).toBe(30);
    });

    it('should ignore a pending options handoff after a newer update reuses the options', async function() {
      const animated = new Chart.Animations(animationChart, {
        value: {properties: ['level.value'], type: 'number', duration: 500}
      });
      const changed = new Chart.Animations(animationChart, {other: {type: 'number', duration: 500}});
      const target = {options: {level: {value: 0}}};

      animated.update(target, {options: {level: {value: 100}, $shared: true}});
      // The old animation has elapsed but its animator has not ticked it yet.
      Chart.animator._getAnims(animationChart).items[0]._start -= 1000;
      changed.update(target, {options: {level: {value: 200}}});
      tickTo(1);
      await new Promise(resolve => setTimeout(resolve));

      expect(target.options.level.value).toBe(200);
    });

    it('should animate the whole property when it is configured beside one of its paths', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level', 'level.value'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBe(true);
      tickTo(0.5);
      expect(target.level).toBeCloseTo(50, 0);
      tickTo(1);
      expect(target.level).toBe(100);
    });

    it('should animate a path when the whole property becomes an object', function() {
      // The animation of the whole property stops at the time of the next update
      vi.useFakeTimers({toFake: ['Date']});
      try {
        const anims = new Chart.Animations(animationChart, {value: {properties: ['level', 'level.value'], type: 'number', easing: 'linear', duration: 500}});
        const target = {level: 0};

        vi.setSystemTime(1000);
        anims.update(target, {level: 100});
        const whole = target.$animations.level;
        vi.setSystemTime(1250);

        expect(anims.update(target, {level: {value: 200}})).toBe(true);
        expect(whole.active()).toBe(false);
        expect(target.level).toEqual({value: 50});
        tickTo(1);
        expect(target.level).toEqual({value: 200});
      } finally {
        vi.useRealTimers();
      }
    });

    it('should start the paths from the previous number of the whole property', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.a', 'level.b'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: 10};

      expect(anims.update(target, {level: {a: 20, b: 30}})).toBe(true);
      expect(target.level).toEqual({a: 10, b: 10});
      tickTo(0.5);
      expect(target.level.a).toBeCloseTo(15);
      expect(target.level.b).toBeCloseTo(20);
      tickTo(1);
      expect(target.level).toEqual({a: 20, b: 30});
    });

    it('should start a deeper path from the previous number of an inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: {inner: 10}};

      anims.update(target, {level: {inner: {value: 20}}});
      expect(target.level.inner.value).toBe(10);
    });

    it('should start a deeper path from the previous number of the whole property', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: 10};

      anims.update(target, {level: {inner: {value: 20}}});
      expect(target.level.inner.value).toBe(10);
    });

    it('should not start a path from a previous value that is not a number', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 'x'};

      anims.update(target, {level: {value: 20}});
      expect(target.level.value).toBe(20);
    });

    it('should not animate a path that stops at a missing inner object', function() {
      const anims = new Chart.Animations(animationChart, {value: {properties: ['a.b.c.value'], type: 'number', duration: 500}});
      const target = {a: {b: {c: {value: 0}}}};
      const a = {};

      expect(anims.update(target, {a})).toBeUndefined();
      expect(target.a).toBe(a);
    });

    it('should assign shared options only after all inner animations complete', async function() {
      const anims = new Chart.Animations(animationChart, {
        fast: {properties: ['level.fast'], type: 'number', duration: 100},
        slow: {properties: ['level.slow'], type: 'number', duration: 500}
      });
      const target = {options: {level: {fast: 0, slow: 0}}};
      const sharedOpts = {level: {fast: 100, slow: 100}, $shared: true};

      // runs the promise callbacks that are waiting
      const settle = () => new Promise((resolve) => setTimeout(resolve));

      expect(anims.update(target, {options: sharedOpts})).toBe(true);
      const active = Chart.animator._getAnims(animationChart).items;
      const fast = active.find(animation => animation._duration === 100);
      fast.tick(fast._start + fast._duration);
      await settle();
      expect(target.options).not.toBe(sharedOpts);

      tickTo(1);
      await settle();
      expect(target.options).toBe(sharedOpts);
    });

    it('should keep options replaced after nested animations finish', async function() {
      const anims = new Chart.Animations(animationChart, {
        value: {properties: ['level.value'], type: 'number', duration: 500}
      });
      const direct = new Chart.Animations(animationChart);
      const target = {options: {level: {value: 0}}};
      const latest = {level: {value: 200}, $shared: true};

      anims.update(target, {options: {level: {value: 100}, $shared: true}});
      tickTo(1);
      direct.update(target, {options: latest});
      await new Promise(resolve => setTimeout(resolve));

      expect(target.options).toBe(latest);
    });

    it('should assign shared options when the inner animations have completed before', async function() {
      const properties = ['level.value'];
      const animated = new Chart.Animations(animationChart, {value: {properties, type: 'number', duration: 500}});
      const direct = new Chart.Animations(animationChart, {value: {properties, type: 'number', duration: 0}});
      const target = {options: {level: {value: 0}}};
      const sharedOpts = {level: {value: 100}, $shared: true};

      animated.update(target, {options: {level: {value: 100}}});
      tickTo(1);
      direct.update(target, {options: sharedOpts});
      await new Promise((resolve) => setTimeout(resolve));

      expect(target.options).toBe(sharedOpts);
    });

    it('should not write the animated values into the dataset options of a chart', function() {
      const radius = {topLeft: 0, topRight: 0};
      const chart = acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1], borderRadius: radius}]},
        options: {
          elements: {bar: {borderRadius: {bottomRight: 4}}},
          animation: {duration: 500},
          animations: {
            corner: {properties: ['borderRadius.topLeft'], type: 'number'},
            numbers: false,
            colors: false
          }
        }
      });
      chart.stop();
      const bar = chart.getDatasetMeta(0).data[0];

      chart.data.datasets[0].borderRadius = {topLeft: 20, topRight: 10};
      chart.update();
      Chart.animator._update(Date.now() + 250);

      expect(radius).toEqual({topLeft: 0, topRight: 0});
      expect(chart.data.datasets[0].borderRadius).toEqual({topLeft: 20, topRight: 10});
      expect(bar.options.borderRadius.topRight).toBe(10);
      expect(bar.options.borderRadius.bottomRight).toBe(4);
      expect(bar.options.borderRadius.topLeft).toBeGreaterThan(0);
      expect(bar.options.borderRadius.topLeft).toBeLessThan(20);

      Chart.animator._update(Date.now() + 1000);
      expect(bar.options.borderRadius.topLeft).toBe(20);
    });

    it('should animate a corner of a bar whose border radius was a number', function() {
      const chart = acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1]}]},
        options: {
          animation: {duration: 500},
          animations: {
            corner: {properties: ['borderRadius.topLeft'], type: 'number'},
            numbers: false,
            colors: false
          }
        }
      });
      chart.stop();
      const bar = chart.getDatasetMeta(0).data[0];
      expect(bar.options.borderRadius).toBe(0);

      chart.data.datasets[0].borderRadius = {topLeft: 20};
      chart.update();
      Chart.animator._update(Date.now() + 250);
      expect(bar.options.borderRadius.topLeft).toBeGreaterThan(0);
      expect(bar.options.borderRadius.topLeft).toBeLessThan(20);

      Chart.animator._update(Date.now() + 1000);
      expect(bar.options.borderRadius.topLeft).toBe(20);
    });

    for (const mode of ['default', 'none']) {
      it(`should stop animating a replaced bar corner in ${mode} mode`, function() {
        const chart = acquireChart({
          type: 'bar',
          data: {labels: ['a'], datasets: [{data: [1], borderRadius: {topLeft: 0}}]},
          options: {
            animation: {duration: 500},
            animations: {
              corner: {properties: ['borderRadius.topLeft'], type: 'number', loop: true},
              numbers: false,
              colors: false
            }
          }
        });
        chart.stop();
        const bar = chart.getDatasetMeta(0).data[0];

        chart.data.datasets[0].borderRadius = {topLeft: 20};
        chart.update();
        const corner = Chart.animator._getAnims(chart).items.find(animation => animation._prop === 'topLeft');
        expect(corner.active()).toBe(true);

        if (mode === 'default') {
          chart.options.animations.corner = false;
        }
        chart.data.datasets[0].borderRadius = 30;
        chart.update(mode);
        Chart.animator._update(Date.now() + 1000);

        expect(bar.options.borderRadius).toBe(30);
        expect(corner.active()).toBe(false);
      });
    }

    it('should stop a looping animation when a direct update replaces private options', function() {
      let radius = {topLeft: 0};
      const chart = acquireChart({
        type: 'bar',
        data: {labels: ['a'], datasets: [{data: [1], borderRadius: () => radius}]},
        options: {
          animation: {duration: 500},
          animations: {
            corner: {properties: ['borderRadius.topLeft'], type: 'number', loop: true},
            numbers: false,
            colors: false
          }
        }
      });
      chart.stop();
      const bar = chart.getDatasetMeta(0).data[0];

      radius = {topLeft: 20};
      chart.update();
      const corner = Chart.animator._getAnims(chart).items.find(animation => animation._prop === 'topLeft');
      const previous = bar.options;
      expect(previous.$shared).toBe(false);
      expect(corner.active()).toBe(true);

      radius = {topLeft: 30};
      chart.update('none');
      Chart.animator._update(Date.now() + 1000);

      expect(bar.options).not.toBe(previous);
      expect(bar.options.borderRadius.topLeft).toBe(30);
      expect(corner.active()).toBe(false);
    });

    for (const type of ['line', 'scatter']) {
      it(`should stop animating replaced ${type} segment data in none mode`, function() {
        const chart = acquireChart({
          type,
          data: {datasets: [{data: [{x: 0, y: 1}, {x: 1, y: 2}], showLine: true, segment: {borderWidth: 3}}]},
          options: {
            animation: {duration: 500},
            scales: {x: {type: 'linear'}},
            animations: {
              segmentData: {properties: ['parsed.y', 'raw.y'], type: 'number', duration: 500, loop: true}
            }
          }
        });
        chart.stop();
        const [point] = chart.getDatasetMeta(0).data;

        chart.data.datasets[0].data = [{x: 0, y: 7}, {x: 1, y: 8}];
        chart.update();
        const {parsed, raw} = point;
        const running = Chart.animator._getAnims(chart).items.filter(animation =>
          animation._target === parsed || animation._target === raw);
        expect(running.length).toBe(2);
        expect(running.every(animation => animation.active())).toBe(true);

        chart.update('none');

        expect(point.parsed).not.toBe(parsed);
        expect(point.raw).not.toBe(raw);
        expect(running.every(animation => !animation.active())).toBe(true);
      });
    }
  });

  it('should not assign shared options to target when animations are cancelled', async function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {option: {duration: 10000}});
    const target = {options: {option: 2}};
    const sharedOpts = {option: 10, $shared: true};

    try {
      expect(anims.update(target, {options: sharedOpts})).toBe(true);
      Chart.animator.stop(chart);
      await new Promise(resolve => setTimeout(resolve));
      expect(target.options).not.toBe(sharedOpts);
    } finally {
      Chart.animator.remove(chart);
    }
  });

  it('should assign final shared options to target after animations complete', async function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {option: {duration: 200}});
    const origOpts = {option: 2};
    const target = {options: origOpts};
    const sharedOpts = {option: 10, $shared: true};
    const sharedOpts2 = {option: 20, $shared: true};

    try {
      expect(anims.update(target, {options: sharedOpts})).toBe(true);
      expect(anims.update(target, {options: sharedOpts2})).toBeUndefined();
      expect(target.options).toBe(origOpts);

      const animation = target.options.$animations.option;
      animation.tick(animation._start + animation._duration);
      await new Promise(resolve => setTimeout(resolve));
      expect(target.options).toBe(sharedOpts2);
    } finally {
      Chart.animator.remove(chart);
    }
  });
});
