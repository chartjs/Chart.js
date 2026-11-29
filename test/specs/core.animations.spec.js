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
    // Moves every animation running on `target` to `fraction` of its duration.
    function tickTo(target, fraction) {
      for (const animation of Object.values(target.$animations)) {
        animation.tick(animation._start + animation._duration * fraction);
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
