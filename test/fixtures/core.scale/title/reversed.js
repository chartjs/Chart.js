function scale(position, align, text) {
  return {
    type: 'linear',
    position,
    reverse: true,
    min: 0,
    max: 1,
    ticks: {display: false},
    grid: {display: false},
    title: {display: true, align, text}
  };
}

module.exports = {
  config: {
    type: 'line',
    options: {
      scales: {
        x: scale('bottom', 'start', 'bottom'),
        xTop: scale('top', 'end', 'top'),
        y: scale('left', 'start', 'left'),
        yRight: scale('right', 'end', 'right'),
        yCenter: scale('center', 'start', 'center'),
        yValue: scale({x: 0.5}, 'end', 'value')
      }
    }
  },
  options: {
    spriteText: true,
    canvas: {height: 256, width: 256}
  }
};
