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
    // Moves every animation running on `target` to `fraction` of its duration,
    // as the animator does: it drops the animations that are no longer active.
    function tickTo(target, fraction) {
      for (const animation of Object.values(target.$animations)) {
        if (animation.active()) {
          animation.tick(animation._start + animation._duration * fraction);
        }
      }
    }

    it('should animate a property of an inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0}};

      expect(anims.update(target, {level: {value: 100}})).toBe(true);

      tickTo(target, 0.5);
      expect(target.level.value).toBeGreaterThan(0);
      expect(target.level.value).toBeLessThan(100);
      tickTo(target, 1);
      expect(target.level.value).toBe(100);
    });

    it('should animate several properties of the same inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value1', 'level.value2'], type: 'number', duration: 500}});
      const target = {level: {value1: 0, value2: 0}};

      expect(anims.update(target, {level: {value1: 100, value2: 100}})).toBe(true);

      tickTo(target, 0.5);
      expect(target.level.value1).toBeGreaterThan(0);
      expect(target.level.value1).toBeLessThan(100);
      expect(target.level.value2).toBeGreaterThan(0);
      expect(target.level.value2).toBeLessThan(100);
      tickTo(target, 1);
      expect(target.level.value1).toBe(100);
      expect(target.level.value2).toBe(100);
    });

    it('should animate a property two levels deep', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level1.level2.value'], type: 'number', duration: 500}});
      const target = {level1: {level2: {value: 0}}};

      expect(anims.update(target, {level1: {level2: {value: 100}}})).toBe(true);

      tickTo(target, 0.5);
      expect(target.level1.level2.value).toBeGreaterThan(0);
      expect(target.level1.level2.value).toBeLessThan(100);
      tickTo(target, 1);
      expect(target.level1.level2.value).toBe(100);
    });

    it('should animate several properties of the same inner object two levels deep', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level1.level2.a', 'level1.level2.b'], type: 'number', duration: 500}});
      const target = {level1: {level2: {a: 0, b: 0}}};

      anims.update(target, {level1: {level2: {a: 100, b: 100}}});

      tickTo(target, 0.5);
      expect(target.level1.level2.a).toBeGreaterThan(0);
      expect(target.level1.level2.a).toBeLessThan(100);
      expect(target.level1.level2.b).toBeGreaterThan(0);
      expect(target.level1.level2.b).toBeLessThan(100);
      tickTo(target, 1);
      expect(target.level1.level2).toEqual({a: 100, b: 100});
    });

    it('should animate a property of an inner object of the options', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {options: {level: {value: 0}}};

      expect(anims.update(target, {options: {level: {value: 100}}})).toBe(true);

      tickTo(target.options, 0.5);
      expect(target.options.level.value).toBeGreaterThan(0);
      expect(target.options.level.value).toBeLessThan(100);
      tickTo(target.options, 1);
      expect(target.options.level.value).toBe(100);
    });

    it('should not animate when the inner object is not an object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBeUndefined();
    });

    it('should not animate when the target has no inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {foo: 0};

      expect(anims.update(target, {foo: 100})).toBeUndefined();
    });

    it('should not take a path with an empty part', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['.value', 'value.', 'value..end'], type: 'number'}});
      expect(anims._pathProperties.size).toBe(0);
    });

    it('should not take a key with an escaped dot for a path', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level\\.value'], type: 'number'}});
      expect(anims._pathProperties.size).toBe(0);
    });

    it('should unescape the dots in the parts of a path', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['my\\.level.value'], type: 'number', duration: 500}});
      const target = {'my.level': {value: 0}};

      expect(anims.update(target, {'my.level': {value: 100}})).toBe(true);
      tickTo(target, 1);
      expect(target['my.level'].value).toBe(100);
    });

    it('should still animate a key that has a dot in it', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {'level.value': 0};

      expect(anims.update(target, {'level.value': 100})).toBe(true);
      tickTo(target, 1);
      expect(target['level.value']).toBe(100);
    });

    it('should not register a path twice when configured again', function() {
      const config = {value: {properties: ['level.value'], type: 'number', duration: 500}};
      const anims = new Chart.Animations({}, config);
      anims.configure(config);
      expect(anims._pathProperties.get('level').length).toBe(1);
    });

    it('should update the properties of the inner object that are not animated', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0, name: 'a'}};

      expect(anims.update(target, {level: {value: 100, name: 'b'}})).toBe(true);

      expect(target.level.name).toBe('b');
      tickTo(target, 1);
      expect(target.level).toEqual({value: 100, name: 'b'});
    });

    it('should assign the new value when the inner object is not an object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBeUndefined();
      expect(target.level).toBe(100);
    });

    it('should assign the new inner object when the target has none', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {};
      const level = {value: 100};

      anims.update(target, {level});
      tickTo(target, 1);
      expect(target.level).toEqual({value: 100});
    });

    it('should start from the new value when the inner object had none', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {}};

      anims.update(target, {level: {value: 100}});
      expect(target.level.value).toBe(100);
    });

    it('should assign the new inner object when its property is not animated', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 0}});
      const target = {level: {value: 0}};
      const level = {value: 100};

      expect(anims.update(target, {level})).toBeUndefined();
      expect(target.level).toBe(level);
    });

    it('should not write into the old or the new inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const oldInner = Object.freeze({value: 0});
      const oldLevel = Object.freeze({inner: oldInner});
      const newInner = Object.freeze({value: 100});
      const newLevel = Object.freeze({inner: newInner});
      const target = {level: oldLevel};

      expect(anims.update(target, {level: newLevel})).toBe(true);
      tickTo(target, 0.5);

      expect(target.level.inner.value).toBeGreaterThan(0);
      expect(target.level.inner.value).toBeLessThan(100);
      expect(oldInner.value).toBe(0);
      expect(newInner.value).toBe(100);
      tickTo(target, 1);
      expect(target.level.inner.value).toBe(100);
    });

    it('should carry a running animation over to the next inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: {value: 0, name: 'a'}};

      anims.update(target, {level: {value: 100, name: 'b'}});
      tickTo(target, 0.5);
      const halfway = target.level.value;
      expect(halfway).toBeCloseTo(50, 0);

      expect(anims.update(target, {level: {value: 200, name: 'c'}})).toBeUndefined();
      expect(target.level.name).toBe('c');
      expect(target.level.value).toBe(halfway);
      tickTo(target, 0.5);
      expect(target.level.value).toBeGreaterThan(halfway);
      expect(target.level.value).toBeLessThan(200);
      tickTo(target, 1);
      expect(target.level).toEqual({value: 200, name: 'c'});
    });

    it('should keep a running animation going when the next update does not animate it', function() {
      const properties = ['level.value'];
      const animated = new Chart.Animations({}, {value: {properties, type: 'number', easing: 'linear', duration: 500}});
      const direct = new Chart.Animations({}, {value: {properties, type: 'number', duration: 0}});
      const target = {level: {value: 0}};

      animated.update(target, {level: {value: 100}});
      tickTo(target, 0.5);
      const halfway = target.level.value;

      direct.update(target, {level: {value: 200}});
      expect(target.level.value).toBe(halfway);
      tickTo(target, 1);
      expect(target.level.value).toBe(200);
    });

    it('should cancel the running animation when the inner object is replaced by a value', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: {value: 0}};

      anims.update(target, {level: {value: 100}});
      const animation = target.$animations['level.value'];
      anims.update(target, {level: 5});

      expect(animation.active()).toBe(false);
      expect(target.level).toBe(5);
    });

    it('should cancel the running animation when the path is gone from the inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: {inner: {value: 0}}};
      const level = {};

      anims.update(target, {level: {inner: {value: 100}}});
      const animation = target.$animations['level.inner.value'];
      anims.update(target, {level});

      expect(animation.active()).toBe(false);
      expect(target.level).toBe(level);
    });

    it('should remove an omitted bar corner while the other corner continues animating', function() {
      let borderRadius = {topLeft: 10, topRight: 20};
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['A'], datasets: [{data: [5], borderRadius: () => borderRadius}]},
        options: {
          animation: false,
          animations: {
            corners: {
              properties: ['borderRadius.topLeft', 'borderRadius.topRight'],
              type: 'number',
              easing: 'linear'
            }
          }
        }
      });
      const bar = chart.getDatasetMeta(0).data[0];

      chart.options.animation = {duration: 500};
      borderRadius = {topLeft: 30, topRight: 40};
      chart.update();

      const left = bar.options.$animations['borderRadius.topLeft'];
      tickTo(bar.options, 0.5);
      expect(bar.options.borderRadius.topRight).toBe(30);

      borderRadius = {topRight: 0};
      chart.update();

      expect(bar.options.borderRadius).not.toHaveProperty('topLeft');
      expect(left.active()).toBe(false);
      expect(bar.options.borderRadius.topRight).toBe(30);
      tickTo(bar.options, 1);
      expect(bar.options.borderRadius).toEqual({topRight: 0});
    });

    it('should animate the whole property when it is configured beside one of its paths', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level', 'level.value'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: 0};

      expect(anims.update(target, {level: 100})).toBe(true);
      tickTo(target, 0.5);
      expect(target.level).toBeCloseTo(50, 0);
      tickTo(target, 1);
      expect(target.level).toBe(100);
    });

    it('should animate a path when the whole property becomes an object', function() {
      // The animation of the whole property stops at the time of the next update
      vi.useFakeTimers({toFake: ['Date']});
      try {
        const anims = new Chart.Animations({}, {value: {properties: ['level', 'level.value'], type: 'number', easing: 'linear', duration: 500}});
        const target = {level: 0};

        vi.setSystemTime(1000);
        anims.update(target, {level: 100});
        const whole = target.$animations.level;
        vi.setSystemTime(1250);

        expect(anims.update(target, {level: {value: 200}})).toBe(true);
        expect(whole.active()).toBe(false);
        expect(target.level).toEqual({value: 50});
        tickTo(target, 1);
        expect(target.level).toEqual({value: 200});
      } finally {
        vi.useRealTimers();
      }
    });

    it('should start the paths from the previous number of the whole property', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.a', 'level.b'], type: 'number', easing: 'linear', duration: 500}});
      const target = {level: 10};

      expect(anims.update(target, {level: {a: 20, b: 30}})).toBe(true);
      expect(target.level).toEqual({a: 10, b: 10});
      tickTo(target, 0.5);
      expect(target.level.a).toBeCloseTo(15);
      expect(target.level.b).toBeCloseTo(20);
      tickTo(target, 1);
      expect(target.level).toEqual({a: 20, b: 30});
    });

    it('should start a deeper path from the previous number of an inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: {inner: 10}};

      anims.update(target, {level: {inner: {value: 20}}});
      expect(target.level.inner.value).toBe(10);
    });

    it('should start a deeper path from the previous number of the whole property', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.inner.value'], type: 'number', duration: 500}});
      const target = {level: 10};

      anims.update(target, {level: {inner: {value: 20}}});
      expect(target.level.inner.value).toBe(10);
    });

    it('should not start a path from a previous value that is not a number', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {level: 'x'};

      anims.update(target, {level: {value: 20}});
      expect(target.level.value).toBe(20);
    });

    it('should not animate a path that stops at a missing inner object', function() {
      const anims = new Chart.Animations({}, {value: {properties: ['a.b.c.value'], type: 'number', duration: 500}});
      const target = {a: {b: {c: {value: 0}}}};
      const a = {};

      expect(anims.update(target, {a})).toBeUndefined();
      expect(target.a).toBe(a);
    });

    it('should assign shared options only after the inner animations complete', async function() {
      const anims = new Chart.Animations({}, {value: {properties: ['level.value'], type: 'number', duration: 500}});
      const target = {options: {level: {value: 0}}};
      const sharedOpts = {level: {value: 100}, $shared: true};

      // runs the promise callbacks that are waiting
      const settle = () => new Promise((resolve) => setTimeout(resolve));

      expect(anims.update(target, {options: sharedOpts})).toBe(true);
      await settle();
      expect(target.options).not.toBe(sharedOpts);

      tickTo(target.options, 1);
      await settle();
      expect(target.options).toBe(sharedOpts);
    });

    it('should assign shared options when the inner animations have completed before', async function() {
      const properties = ['level.value'];
      const animated = new Chart.Animations({}, {value: {properties, type: 'number', duration: 500}});
      const direct = new Chart.Animations({}, {value: {properties, type: 'number', duration: 0}});
      const target = {options: {level: {value: 0}}};
      const sharedOpts = {level: {value: 100}, $shared: true};

      animated.update(target, {options: {level: {value: 100}}});
      tickTo(target.options, 1);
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
});
