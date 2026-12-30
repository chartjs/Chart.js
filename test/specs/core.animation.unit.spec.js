describe('Chart.Animation', function() {
  it('should animate boolean', function() {
    const target = {prop: false};
    const anim = new Chart.Animation({duration: 1000}, target, 'prop', true);
    expect(anim.active()).toBe(true);

    anim.tick(anim._start + 500);
    expect(anim.active()).toBe(true);
    expect(target.prop).toBe(false);

    anim.tick(anim._start + 501);
    expect(anim.active()).toBe(true);
    expect(target.prop).toBe(true);

    anim.tick(anim._start - 100);
    expect(anim.active()).toBe(true);
    expect(target.prop).toBe(false);

    anim.tick(anim._start + 1000);
    expect(anim.active()).toBe(false);
    expect(target.prop).toBe(true);
  });

  describe('color', function() {
    it('should fall back to transparent', function() {
      const target = {};
      const anim = new Chart.Animation({duration: 1000, type: 'color'}, target, 'color', 'red');
      anim._from = undefined;
      anim.tick(anim._start + 500);
      expect(target.color).toEqual('#FF000080');

      anim._from = 'blue';
      anim._to = undefined;
      anim.tick(anim._start + 500);
      expect(target.color).toEqual('#0000FF80');
    });

    it('should mix oklch() colors', function() {
      const target = {color: 'transparent'};
      const anim = new Chart.Animation({duration: 1000, type: 'color'}, target, 'color', 'oklch(62.8% 0.2577 29.23)');
      anim.tick(anim._start + 500);
      expect(target.color).toEqual('#FF000080');
    });

    it('should not try to mix invalid color', function() {
      const target = {color: 'blue'};
      const anim = new Chart.Animation({duration: 1000, type: 'color'}, target, 'color', 'invalid');
      anim.tick(anim._start + 500);
      expect(target.color).toEqual('invalid');
    });
  });

  it('should loop', function() {
    const target = {value: 0};
    const anim = new Chart.Animation({duration: 100, loop: true}, target, 'value', 10);
    anim.tick(anim._start + 50);
    expect(target.value).toEqual(5);
    anim.tick(anim._start + 100);
    expect(target.value).toEqual(10);
    anim.tick(anim._start + 150);
    expect(target.value).toEqual(5);
    anim.tick(anim._start + 400);
    expect(target.value).toEqual(0);
  });

  it('should update', function() {
    const target = {testColor: 'transparent'};
    const anim = new Chart.Animation({duration: 100, type: 'color'}, target, 'testColor', 'red');

    anim.tick(anim._start + 50);
    expect(target.testColor).toEqual('#FF000080');

    anim.update({duration: 500}, 'blue', Date.now());
    anim.tick(anim._start + 250);
    expect(target.testColor).toEqual('#4000BFBF');

    anim.tick(anim._start + 500);
    expect(target.testColor).toEqual('blue');
  });

  it('should use the new easing when retargeting a running animation', function() {
    const target = {value: 0};
    const anim = new Chart.Animation({duration: 100, easing: 'linear'}, target, 'value', 8, 0);
    anim.tick(50);
    expect(target.value).toBe(4);

    anim.update({duration: 100, easing: 'easeInQuad'}, 12, 50);
    anim.tick(100);
    expect(target.value).toBe(6);

    anim.update({duration: 100}, 14, 100);
    anim.tick(150);
    expect(target.value).toBe(8);
  });

  it('should switch between custom and built-in interpolation on update', function() {
    const target = {value: 0};
    const anim = new Chart.Animation({duration: 100}, target, 'value', 8, 0);
    anim.tick(50);

    const hold = from => from;
    anim.update({duration: 100, fn: hold}, 12, 50);
    anim.tick(100);
    expect(target.value).toBe(4);

    anim.update({duration: 100, type: 'number'}, 16, 100);
    anim.tick(150);
    expect(target.value).toBe(10);
  });

  it('should keep the color interpolator when the new transition only sets a duration', function() {
    const chart = {_animationDate: 100};
    const target = {color: 'red'};
    try {
      new Chart.Animations(chart, {color: {type: 'color', duration: 100}}).update(target, {color: 'blue'});
      new Chart.Animations(chart, {color: {duration: 100}}).update(target, {color: 'green'});
      target.$animations.color.tick(150);
      expect(target.color).toBe('#804000');
    } finally {
      Chart.animator.remove(chart);
    }
  });

  it('should release waiters after update and settle new waiters on completion', async function() {
    const target = {value: 0};
    const cfg = {duration: 100};
    const anim = new Chart.Animation(cfg, target, 'value', 10, 0);
    const first = anim.wait().then(() => 'resolved', () => 'rejected');
    const second = anim.wait().then(() => 'resolved', () => 'rejected');
    anim.update(cfg, 20, 1);

    expect(await Promise.all([first, second])).toEqual(['rejected', 'rejected']);
    expect(anim._promises || []).toHaveLength(0);

    const current = anim.wait();
    anim.tick(anim._start + anim._duration);
    await current;
    expect(target.value).toBe(20);
    expect(anim._promises || []).toHaveLength(0);
  });

  it('should release waiters when an animation is cancelled', async function() {
    const anim = new Chart.Animation({duration: 1000}, {value: 0}, 'value', 10);
    const waiting = anim.wait().then(() => 'resolved', () => 'rejected');
    anim.cancel();

    expect(await waiting).toBe('rejected');
    expect(anim._promises || []).toHaveLength(0);
  });

  it('should not accumulate waiters when shared options are updated repeatedly', async function() {
    const chart = {};
    const anims = new Chart.Animations(chart, {option: {duration: 1000}});
    const target = {options: {option: 0}};
    let shared;
    try {
      for (let i = 1; i <= 1000; i++) {
        shared = {option: i, $shared: true};
        anims.update(target, {options: shared});
      }

      const anim = target.options.$animations.option;
      expect(anim._promises).toHaveLength(1);
      anim.tick(anim._start + anim._duration);
      await Promise.resolve();
      await Promise.resolve();

      expect(target.options).toBe(shared);
      expect(anim._promises || []).toHaveLength(0);
    } finally {
      Chart.animator.remove(chart);
    }
  });

  it('should not update when finished', function() {
    const target = {testColor: 'transparent'};
    const anim = new Chart.Animation({duration: 100, type: 'color'}, target, 'testColor', 'red');

    anim.tick(anim._start + 100);
    expect(target.testColor).toEqual('red');
    expect(anim.active()).toBe(false);

    anim.update({duration: 500}, 'blue', Date.now());
    expect(anim._duration).toEqual(100);
    expect(anim._to).toEqual('red');
  });
});
