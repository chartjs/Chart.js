function scale(position, align, text) {
  return {
    type: 'linear',
    position,
    reverse: false,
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
      plugins: {legend: false},
      scales: {
        x: {type: 'linear', min: 0, max: 1, display: false},
        yCenterStart: scale('center', 'start', 'center start'),
        yCenterEnd: scale('center', 'end', 'center end'),
        yValueStart: scale({x: 0.75}, 'start', 'value start'),
        yValueEnd: scale({x: 0.75}, 'end', 'value end')
      }
    }
  },
  options: {
    spriteText: true,
    canvas: {height: 256, width: 256}
  }
};
