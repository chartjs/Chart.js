describe('Legend navigation tests', function() {
  // The number of items on the current page; the hit boxes cover every item.
  const pageItemCount = (legend) => (legend.navigation ? legend.navigation.end - legend.navigation.start : legend.legendHitBoxes.length);

  it('should not change legendItems when navigation is active', function() {
    const chart = acquireChart({
      type: 'doughnut',
      data: {
        labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
        datasets: [{
          data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
        }]
      },
      options: {
        plugins: {
          legend: {
            display: true,
            position: 'top',
            navigation: {
              display: true,
              maxLines: 1
            }
          }
        },
      }
    });

    expect(chart.legend.navigation).toBeTruthy();
    expect(chart.legend.legendItems.length).toBe(10);
    expect(chart.legend.navigation.end - chart.legend.navigation.start).toBe(4);
  });

  describe('horizontal', function() {
    it('should not show navigation by default', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              maxHeight: 100
            }
          }
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should not show navigation if display false', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: false
              }
            }
          }
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should not show navigation if options is false', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: false
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should show navigation if display true', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3'],
            datasets: [{
              data: [10, 20, 30]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: {
                  display: true,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(3);
    });

    it('should not show navigation if display auto and enough space', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2'],
            datasets: [{
              data: [10, 20]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(2);
      expect(chart.legend.legendItems.length).toBe(2);
    });

    it('should show navigation if display auto and low space', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: 'auto',
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
    });

    it('should change pages when clicking on the navigation', async function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: true,
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.navigation).toBeTruthy();
      expect(chart.legend.navigation.page).toBe(0);

      const next = {
        x: chart.legend.navigation.next.x + (chart.legend.options.navigation.arrowSize / 2),
        y: chart.legend.navigation.next.y + (chart.legend.options.navigation.arrowSize / 2)
      };

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(1);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(2);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(2);

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(2);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(2);

      const prev = {
        x: chart.legend.navigation.prev.x + (chart.legend.options.navigation.arrowSize / 2),
        y: chart.legend.navigation.prev.y + (chart.legend.options.navigation.arrowSize / 2)
      };

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(1);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(0);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(0);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);
    });

    it('should show navigation after changing the options', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: {
                  display: false,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.options.plugins.legend.navigation.display = true;
      chart.update();

      expect(chart.legend.navigation).toBeTruthy();
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);
    });

    it('should hide navigation after changing the options', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: {
                  display: true,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      chart.options.plugins.legend.navigation.display = false;
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should show navigation after adding labels when display auto', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4'],
          datasets: [{
            data: [10, 20, 30, 40]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: 'auto',
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(4);

      chart.data.labels.push('Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10');
      chart.update();

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should hide navigation after removing labels when display auto', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: 'auto',
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.data.labels.splice(4, 6);
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(4);
    });

    it('should respect max rows', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: 'auto',
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.options.plugins.legend.navigation.maxLines = 2;
      chart.update();

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(8);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.options.plugins.legend.navigation.maxLines = 3;
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should respect horizontal grid', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['AAAAAAAAAAAAAAAAAAAA', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: true,
                maxLines: 5,
                grid: {
                  x: true
                }
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();

      const padding = chart.options.plugins.legend.labels.padding;
      const widest = Math.max(...chart.legend.legendHitBoxes.map((box) => box.width));
      // The distance between two short items next to each other in a row.
      const step = () => {
        const boxes = chart.legend.legendHitBoxes;
        const i = boxes.findIndex((box, index) => index > 0 && boxes[index + 1] && boxes[index + 1].row === box.row);
        expect(i).toBeGreaterThan(0);
        return boxes[i + 1].left - boxes[i].left;
      };

      // Every item takes the width of the widest one.
      expect(chart.legend._labelLayout.cellWidth).toBe(widest);
      expect(step()).toBeCloseTo(widest + padding, 6);

      chart.options.plugins.legend.navigation.grid.x = false;
      chart.update();

      expect(chart.legend._labelLayout.cellWidth).toBe(0);
      expect(step()).toBeLessThan(widest + padding);
    });

    it('should respect vertical grid', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: [['Label 1', 'Multiline'], 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10',
            'Label 11', 'Label 12', 'Label 13', 'Label 14', 'Label 15', 'Label 16', 'Label 17', 'Label 18', 'Label 19', 'Label 20'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'top',
              navigation: {
                display: true,
                maxLines: 5,
                grid: {
                  y: true
                }
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();

      const padding = chart.options.plugins.legend.labels.padding;
      // The top of each row on the current page, from the first one.
      const rowTops = () => {
        const {legendHitBoxes} = chart.legend;
        const {start, end} = chart.legend._getPageRange();
        const tops = [];
        for (let i = start; i < end; i++) {
          tops[legendHitBoxes[i].row - legendHitBoxes[start].row] = legendHitBoxes[i].top;
        }
        return tops.map((top) => top - tops[0]);
      };
      const tallest = Math.max(...chart.legend.legendHitBoxes.map((box) => box.height));

      // Every row is as tall as the tallest item, the two-line one in the first row.
      const tops = rowTops();
      expect(tops.length).toBeGreaterThan(2);
      tops.forEach((top, row) => expect(top).toBeCloseTo(row * (tallest + padding), 6));

      chart.options.plugins.legend.navigation.grid.y = false;
      chart.update();

      // Without the grid, the rows after the first one keep the height of their one-line items.
      const ownTops = rowTops();
      expect(ownTops[2] - ownTops[1]).toBeLessThan(tallest + padding);
    });

    it('should show navigation on resize when display auto', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'top',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 800, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(8);
      expect(chart.legend.legendItems.length).toBe(8);

      chart.resize(512, 512);

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(5);
      expect(chart.legend.legendItems.length).toBe(8);
    });
  });

  describe('vertical', function() {
    it('should not show navigation by default', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10', 'Label 11', 'Label 12', 'Label 13', 'Label 14', 'Label 15'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10, 20, 30, 40, 50, 60]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                maxWidth: 100,
              }
            }
          }
        },
        {
          canvas: {width: 512, height: 250}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(15);
      expect(chart.legend.legendItems.length).toBe(15);
    });

    it('should not show navigation if display false', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'right',
              navigation: {
                display: false
              }
            }
          }
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should not show navigation if options is false', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'right',
              navigation: false
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should show navigation if display true', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3'],
          datasets: [{
            data: [10, 20, 30]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'right',
              navigation: {
                display: true,
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(3);
    });

    it('should not show navigation if display auto and enough space', function() {
      const chart = acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2'],
          datasets: [{
            data: [10, 20]
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true,
              position: 'right',
              navigation: {
                display: 'auto',
                maxLines: 1
              }
            }
          },
        }
      });

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(2);
      expect(chart.legend.legendItems.length).toBe(2);
    });

    it('should show navigation if display auto and low space', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should change pages when clicking on the navigation', async function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: true,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.navigation).toBeTruthy();
      expect(chart.legend.navigation.page).toBe(0);

      const next = {
        x: chart.legend.navigation.next.x + (chart.legend.options.navigation.arrowSize / 2),
        y: chart.legend.navigation.next.y + (chart.legend.options.navigation.arrowSize / 2)
      };

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(1);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(2);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(2);

      await triggerMouseEvent(chart, 'click', next);

      expect(chart.legend.navigation.page).toBe(2);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(2);

      const prev = {
        x: chart.legend.navigation.prev.x + (chart.legend.options.navigation.arrowSize / 2),
        y: chart.legend.navigation.prev.y + (chart.legend.options.navigation.arrowSize / 2)
      };

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(1);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(0);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);

      await triggerMouseEvent(chart, 'click', prev);

      expect(chart.legend.navigation.page).toBe(0);
      expect(chart.legend.legendItems.length).toBe(10);
      expect(pageItemCount(chart.legend)).toBe(4);
    });

    it('should show navigation after changing the options', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: false,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.options.plugins.legend.navigation.display = true;
      chart.update();

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should hide navigation after changing the options', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: true,
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.options.plugins.legend.navigation.display = false;
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should show navigation after adding labels when display auto', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4'],
            datasets: [{
              data: [10, 20, 30, 40]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(4);

      chart.data.labels.push('Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10');
      chart.update();

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should hide navigation after removing labels when display auto', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);

      chart.data.labels.splice(4, 6);
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(4);
    });

    it('should respect max cols', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 800, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(10);

      // Without the room for the controls, the items fit in two columns, so
      // the navigation is not needed.
      chart.options.plugins.legend.navigation.maxLines = 2;
      chart.update();

      expect(chart.legend.navigation).toBeUndefined();
      expect(chart.legend.columnSizes.length).toBe(2);
      expect(pageItemCount(chart.legend)).toBe(10);
      expect(chart.legend.legendItems.length).toBe(10);
    });

    it('should respect horizontal grid', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['AAAAAAAAAAAAAAA', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                maxWidth: 800,
                navigation: {
                  display: true,
                  maxLines: 5,
                  grid: {
                    x: true
                  }
                }
              }
            },
          }
        },
        {
          canvas: {width: 800, height: 130}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();

      const padding = chart.options.plugins.legend.labels.padding;
      // The left of each column on the current page, from the first one.
      const columnLefts = () => {
        const {legendHitBoxes} = chart.legend;
        const {start, end} = chart.legend._getPageRange();
        const lefts = [];
        for (let i = start; i < end; i++) {
          lefts[legendHitBoxes[i].col - legendHitBoxes[start].col] = legendHitBoxes[i].left;
        }
        return lefts.map((left) => left - lefts[0]);
      };
      const widest = Math.max(...chart.legend.legendHitBoxes.map((box) => box.width));

      // Every column is as wide as the widest item, the first one.
      const lefts = columnLefts();
      expect(lefts.length).toBeGreaterThan(2);
      lefts.forEach((left, col) => expect(left).toBeCloseTo(col * (widest + padding), 6));

      chart.options.plugins.legend.navigation.grid.x = false;
      chart.update();

      // Without the grid, the columns after the first one keep the width of their items.
      const ownLefts = columnLefts();
      expect(ownLefts[2] - ownLefts[1]).toBeLessThan(widest + padding);
    });

    it('should respect vertical grid', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: [['Label 1', 'Multiline'], 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: true,
                  maxLines: 5,
                  grid: {
                    y: true
                  }
                }
              }
            },
          }
        },
        {
          canvas: {width: 800, height: 200}
        }
      );

      expect(chart.legend.navigation).toBeTruthy();

      const padding = chart.options.plugins.legend.labels.padding;
      const tallest = Math.max(...chart.legend.legendHitBoxes.map((box) => box.height));
      // The distance between two one-line items, one under the other in a column.
      const step = () => {
        const boxes = chart.legend.legendHitBoxes;
        const i = boxes.findIndex((box, index) => index > 0 && boxes[index + 1] && boxes[index + 1].col === box.col);
        expect(i).toBeGreaterThan(0);
        return boxes[i + 1].top - boxes[i].top;
      };

      // Every item takes the height of the tallest one.
      expect(chart.legend._labelLayout.cellHeight).toBe(tallest);
      expect(step()).toBeCloseTo(tallest + padding, 6);

      chart.options.plugins.legend.navigation.grid.y = false;
      chart.update();

      expect(chart.legend._labelLayout.cellHeight).toBe(0);
      expect(step()).toBeLessThan(tallest + padding);
    });

    it('should show navigation on resize when display auto', function() {
      const chart = acquireChart(
        {
          type: 'doughnut',
          data: {
            labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8'],
            datasets: [{
              data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
            }]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: true,
                position: 'right',
                navigation: {
                  display: 'auto',
                  maxLines: 1
                }
              }
            },
          }
        },
        {
          canvas: {width: 512, height: 512}
        }
      );

      expect(chart.legend.navigation).toBeUndefined();
      expect(pageItemCount(chart.legend)).toBe(8);
      expect(chart.legend.legendItems.length).toBe(8);

      chart.resize(512, 130);

      expect(chart.legend.navigation).toBeTruthy();
      expect(pageItemCount(chart.legend)).toBe(4);
      expect(chart.legend.legendItems.length).toBe(8);
    });
  });

  describe('rtl', function() {
    function createChart(position, rtl, navigation) {
      return acquireChart({
        type: 'doughnut',
        data: {
          labels: ['Label 1', 'Label 2', 'Label 3', 'Label 4', 'Label 5', 'Label 6', 'Label 7', 'Label 8', 'Label 9', 'Label 10'],
          datasets: [{
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 10]
          }]
        },
        options: {
          plugins: {
            legend: {
              position,
              rtl,
              navigation: Object.assign({display: true}, navigation)
            }
          }
        }
      });
    }

    // The x of a box of the given width, mirrored inside the legend.
    function mirrorX(legend, x, width) {
      return legend.left + legend.right - x - width;
    }

    for (const [position, navigation] of [['top', {maxLines: 1}], ['top', {maxLines: 2}], ['right', {maxLines: 1}], ['left', {maxLines: 2}]]) {
      it(`should mirror the navigation controls of a ${position} legend with ${JSON.stringify(navigation)}`, function() {
        const ltr = createChart(position, false, navigation).legend;
        const rtl = createChart(position, true, navigation).legend;

        expect(rtl.navigation).toBeTruthy();
        expect(rtl.left).toBeCloseTo(ltr.left, 3);
        expect(rtl.right).toBeCloseTo(ltr.right, 3);

        for (const button of ['prev', 'next']) {
          const {x, y} = ltr.navigation[button];
          expect(rtl.navigation[button].x, button).toBeCloseTo(mirrorX(ltr, x, ltr.options.navigation.arrowSize), 3);
          expect(rtl.navigation[button].y, button).toBeCloseTo(y, 3);
        }

        // The previous button comes first in the reading direction.
        expect(ltr.navigation.prev.x).toBeLessThan(ltr.navigation.next.x);
        expect(rtl.navigation.prev.x).toBeGreaterThan(rtl.navigation.next.x);

        // The page count is drawn between the buttons, so the gap keeps its width.
        const ltrGap = ltr.navigation.next.x - (ltr.navigation.prev.x + ltr.options.navigation.arrowSize);
        const rtlGap = rtl.navigation.prev.x - (rtl.navigation.next.x + rtl.options.navigation.arrowSize);
        expect(rtlGap).toBeCloseTo(ltrGap, 3);
      });
    }

    it('should change pages when clicking on the mirrored navigation', async function() {
      const chart = createChart('top', true, {maxLines: 1});
      const center = (button) => ({
        x: chart.legend.navigation[button].x + (chart.legend.options.navigation.arrowSize / 2),
        y: chart.legend.navigation[button].y + (chart.legend.options.navigation.arrowSize / 2)
      });

      expect(chart.legend.navigation.page).toBe(0);
      expect(chart.legend.navigation.totalPages).toBeGreaterThan(1);

      await triggerMouseEvent(chart, 'click', center('next'));
      expect(chart.legend.navigation.page).toBe(1);

      await triggerMouseEvent(chart, 'click', center('prev'));
      expect(chart.legend.navigation.page).toBe(0);
    });

    it('should give the outer side of the mirrored buttons the larger click area', function() {
      const chart = createChart('top', true, {maxLines: 1});
      const legend = chart.legend;
      const {prev, next} = legend.navigation;
      const {arrowSize} = chart.options.plugins.legend.navigation;
      const padding = arrowSize * 0.3;
      const y = prev.y + (arrowSize / 2);

      // The previous button is on the right: its outer side is the right one.
      expect(legend._getNavigationDirAt(prev.x + arrowSize + padding - 0.5, y)).toBe(-1);
      expect(legend._getNavigationDirAt(prev.x - padding + 0.5, y)).toBe(0);
      // The next button is on the left: its outer side is the left one.
      expect(legend._getNavigationDirAt(next.x - padding + 0.5, y)).toBe(1);
      expect(legend._getNavigationDirAt(next.x + arrowSize + padding - 0.5, y)).toBe(0);
    });
  });

  describe('paging', function() {
    const makeLabels = (count, text = (i) => `Label ${i + 1}`) => Array.from({length: count}, (_, i) => text(i));

    function createChart(legend, labels = makeLabels(30), canvas) {
      return acquireChart({
        type: 'doughnut',
        data: {labels, datasets: [{data: labels.map(() => 1)}]},
        options: {animation: false, plugins: {legend}}
      }, canvas && {canvas});
    }

    // The number of rows or columns on the current page.
    function pageLines(legend) {
      const {legendHitBoxes: boxes, navigation: {start, end}} = legend;
      const line = legend.isHorizontal() ? 'row' : 'col';
      return boxes[end - 1][line] - boxes[start][line] + 1;
    }

    function clickButton(chart, button) {
      const {arrowSize} = chart.legend.options.navigation;
      const {x, y} = chart.legend.navigation[button];
      return triggerMouseEvent(chart, 'click', {x: x + arrowSize / 2, y: y + arrowSize / 2});
    }

    async function goToLastPage(chart) {
      const {totalPages} = chart.legend.navigation;
      for (let i = 1; i < totalPages; i++) {
        await clickButton(chart, 'next');
      }
      expect(chart.legend.navigation.page).toBe(totalPages - 1);
    }

    for (const width of [230, 200, 120]) {
      it(`should not leave a page empty when the first item is wider than a ${width}px legend`, function() {
        const chart = createChart(
          {position: 'top', navigation: {display: true, maxLines: 1}},
          ['Quarterly revenue by region north', 'b', 'c'],
          {width, height: 300}
        );
        const {navigation, legendHitBoxes} = chart.legend;

        expect(navigation.totalPages).toBe(3);
        expect(navigation.start).toBe(0);
        expect(navigation.end).toBe(1);
        expect(legendHitBoxes.map((box) => box.row)).toEqual([0, 1, 2]);
        // The buttons stay inside the legend.
        expect(navigation.prev.x).toBeGreaterThanOrEqual(chart.legend.left);
        expect(navigation.next.x).toBeGreaterThanOrEqual(chart.legend.left);
      });
    }

    for (const position of ['top', 'right']) {
      it(`should not show the navigation of a ${position} legend in auto mode when everything fits`, function() {
        const chart = createChart({position, navigation: {display: 'auto', maxLines: 1}}, ['a', 'b', 'c']);

        expect(chart.legend.navigation).toBeUndefined();
        expect(chart.legend.legendHitBoxes.length).toBe(3);
      });
    }

    it('should show a single page when display is true', function() {
      const chart = createChart({position: 'top', navigation: {display: true}}, ['a', 'b', 'c']);
      const fillText = vi.spyOn(chart.ctx, 'fillText');

      chart.draw();

      expect(chart.legend.navigation.totalPages).toBe(1);
      expect(fillText.mock.calls.map((call) => call[0])).toContain('1/1');
    });

    for (const position of ['top', 'left']) {
      it(`should keep the hit boxes of a ${position} legend paired with the legend items on every page`, async function() {
        const chart = createChart({position, navigation: {display: true, maxLines: 1}}, makeLabels(60));
        const legend = chart.legend;

        expect(legend.navigation.totalPages).toBeGreaterThan(1);
        expect(legend.legendHitBoxes.length).toBe(legend.legendItems.length);

        await clickButton(chart, 'next');

        const {page, start, end} = legend.navigation;
        expect(page).toBe(1);
        expect(start).toBeGreaterThan(0);
        expect(legend.legendHitBoxes.length).toBe(legend.legendItems.length);
        for (let i = start; i < end; i++) {
          const box = legend.legendHitBoxes[i];
          expect(legend._getLegendItemAt(box.left + box.width / 2, box.top + box.height / 2), `${i}`).toBe(legend.legendItems[i]);
        }
      });
    }

    it('should change the page without fitting the legend again', async function() {
      const chart = createChart({position: 'top', navigation: {display: true, maxLines: 1}});
      const fit = vi.spyOn(chart.legend, 'fit');
      const {width, height} = chart.legend;

      await clickButton(chart, 'next');

      expect(chart.legend.navigation.page).toBe(1);
      expect(fit).not.toHaveBeenCalled();
      expect(chart.legend.width).toBe(width);
      expect(chart.legend.height).toBe(height);
    });

    it('should measure each label once on update', function() {
      const count = (display) => {
        const chart = createChart({position: 'top', navigation: {display}}, makeLabels(100));
        const measureText = vi.spyOn(chart.ctx, 'measureText');
        chart.update();
        return measureText.mock.calls.length;
      };
      const withoutNavigation = count(false);

      // The page count label is measured too.
      expect(count('auto')).toBeLessThanOrEqual(withoutNavigation + 1);
      expect(count(true)).toBeLessThanOrEqual(withoutNavigation + 1);
    });

    it('should take as many rows as fit in maxHeight', function() {
      const chart = createChart({position: 'top', maxHeight: 100, navigation: {display: true}});
      const legend = chart.legend;
      const padding = legend.options.labels.padding;
      const navHeight = legend.navigation._navHeight;
      const rowHeight = legend._rowHeights[0];

      // 100 - 10 (padding) - 24 (controls) - 10 leaves 56: two rows of 12 + 10.
      expect(rowHeight).toBe(12);
      expect(navHeight).toBe(24);
      expect(pageLines(legend)).toBe(2);
      expect(legend.height).toBe(padding + 2 * (rowHeight + padding) + navHeight + 10);
      expect(legend.navigation.totalPages).toBe(Math.ceil(legend._rowHeights.length / 2));
    });

    it('should take as many columns as fit in maxWidth', function() {
      // Labels without text: every column is 40 (box) + 6 wide.
      const chart = createChart({position: 'left', maxWidth: 200, navigation: {display: true}}, makeLabels(40, () => ''), {width: 800, height: 150});
      const legend = chart.legend;

      expect(legend.columnSizes[0].width).toBe(46);
      // 200 - 10 leaves 190: three columns of 46 + 10.
      expect(pageLines(legend)).toBe(3);
      expect(legend.width).toBe(3 * 56 + 10);
      expect(legend.navigation.totalPages).toBe(Math.ceil(legend.columnSizes.length / 3));
    });

    it('should show one row per page when maxHeight is smaller than a row', function() {
      const chart = createChart({position: 'top', maxHeight: 20, navigation: {display: true}});
      const legend = chart.legend;

      expect(legend._rowHeights.length).toBeGreaterThan(1);
      expect(pageLines(legend)).toBe(1);
      expect(legend.navigation.totalPages).toBe(legend._rowHeights.length);
    });

    it('should keep a row that fits exactly on the page', function() {
      // Two rows: 10 (padding) + 2 * (12 + 10) + 24 (controls) + 10.
      const chart = createChart({position: 'top', maxHeight: 88, navigation: {display: true}});

      expect(pageLines(chart.legend)).toBe(2);

      chart.options.plugins.legend.maxHeight = 87;
      chart.update();

      expect(pageLines(chart.legend)).toBe(1);
    });

    it('should keep a column that fits exactly on the page', function() {
      // Two columns: 2 * (46 + 10) + 10.
      const chart = createChart({position: 'left', maxWidth: 122, navigation: {display: true}}, makeLabels(40, () => ''), {width: 800, height: 150});

      expect(pageLines(chart.legend)).toBe(2);

      chart.options.plugins.legend.maxWidth = 121;
      chart.update();

      expect(pageLines(chart.legend)).toBe(1);
    });

    it('should limit the lines of a page to maxLines when more would fit', function() {
      const chart = createChart({position: 'top', maxHeight: 100, navigation: {display: true, maxLines: 1}});

      expect(pageLines(chart.legend)).toBe(1);
    });

    it('should cut the pages from the rows wrapped within maxWidth', function() {
      const chart = createChart({position: 'top', maxWidth: 300, navigation: {display: true, maxLines: 2}}, makeLabels(12), {width: 600, height: 300});
      const legend = chart.legend;
      const {start, end, totalPages, prev} = legend.navigation;
      const rows = legend.lineWidths.length;

      // The rows wrap within maxWidth, not within the width of the canvas.
      legend.lineWidths.forEach((width) => expect(width).toBeLessThanOrEqual(300));
      expect(rows).toBeGreaterThan(createChart({position: 'top'}, makeLabels(12), {width: 600, height: 300}).legend.lineWidths.length);
      expect(totalPages).toBe(Math.ceil(rows / 2));
      expect(pageLines(legend)).toBe(2);
      // The rows of the page are above the controls, inside the legend.
      legend.legendHitBoxes.slice(start, end).forEach((box) => expect(box.top + box.height).toBeLessThanOrEqual(prev.y));
      expect(prev.y + legend.options.navigation.arrowSize).toBeLessThanOrEqual(legend.bottom);
    });

    it('should keep room for the controls in the columns wrapped within maxHeight', function() {
      for (const display of [true, 'auto']) {
        const chart = createChart({position: 'right', maxHeight: 150, navigation: {display, maxLines: 1}}, makeLabels(30), {width: 600, height: 400});
        const legend = chart.legend;
        const {totalPages, _navHeight: navHeight} = legend.navigation;
        const columns = legend.columnSizes;
        const unlimited = createChart({position: 'right', navigation: {display, maxLines: 1}}, makeLabels(30), {width: 600, height: 400}).legend;

        expect(columns.length, `display ${display}`).toBeGreaterThan(unlimited.columnSizes.length);
        columns.forEach((column) => expect(column.height, `display ${display}`).toBeLessThanOrEqual(150 - navHeight));
        expect(totalPages, `display ${display}`).toBe(columns.length);
      }
    });

    it('should stay on a valid page when the data shrinks', async function() {
      const chart = createChart({position: 'top', navigation: {display: true, maxLines: 1}});
      await goToLastPage(chart);

      chart.data.labels = ['a', 'b', 'c'];
      chart.data.datasets[0].data = [1, 2, 3];
      chart.update();

      const {page, totalPages, start, end} = chart.legend.navigation;
      expect(totalPages).toBe(1);
      expect(page).toBe(0);
      expect(start).toBe(0);
      expect(end).toBe(3);
    });

    it('should stay on a valid page when the chart is resized', async function() {
      const chart = createChart({position: 'top', navigation: {display: true, maxLines: 1}}, makeLabels(30), {width: 300, height: 300});
      const pagesBefore = chart.legend.navigation.totalPages;
      await goToLastPage(chart);

      chart.resize(1200, 300);

      const {page, totalPages, start, end} = chart.legend.navigation;
      expect(totalPages).toBeLessThan(pagesBefore);
      expect(page).toBe(totalPages - 1);
      expect(end).toBe(30);
      expect(start).toBeLessThan(end);
    });

    for (const [grid, x, y] of [[true, true, true], [false, false, false], [{x: true}, true, false], [{y: true}, false, true]]) {
      it(`should size the cells for grid ${JSON.stringify(grid)}`, function() {
        const chart = createChart({position: 'top', navigation: {display: true, grid}}, [['Two', 'lines'], 'A longer label', 'c']);
        const {legendHitBoxes: boxes, _labelLayout: {cellWidth, cellHeight}} = chart.legend;

        expect(cellWidth).toBe(x ? Math.max(...boxes.map((box) => box.width)) : 0);
        expect(cellHeight).toBe(y ? Math.max(...boxes.map((box) => box.height)) : 0);
      });
    }

    describe('arrows', function() {
      const color = '#ff0000';

      // The triangles that drawing the navigation fills: where they point,
      // their colour and their opacity.
      function drawnArrows(chart) {
        const ctx = chart.ctx;
        const arrows = [];
        let points = [];
        vi.spyOn(ctx, 'beginPath').mockImplementation(() => {
          points = [];
        });
        vi.spyOn(ctx, 'moveTo').mockImplementation((x, y) => points.push({x, y}));
        vi.spyOn(ctx, 'lineTo').mockImplementation((x, y) => points.push({x, y}));
        vi.spyOn(ctx, 'fill').mockImplementation(() => {
          const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
          const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
          // The first point is the tip.
          const dx = points[0].x - x;
          const dy = points[0].y - y;
          const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          arrows.push({direction, color: ctx.fillStyle, active: ctx.globalAlpha === 1, count: points.length});
        });

        chart.legend._drawNavigation();
        vi.restoreAllMocks();

        return arrows;
      }

      function createArrowChart(legend) {
        return createChart({position: 'top', ...legend, labels: {color}, navigation: {display: true, maxLines: 1, ...legend.navigation}});
      }

      it('should draw the previous arrow inactive on the first page', function() {
        const chart = createArrowChart({});

        expect(drawnArrows(chart)).toEqual([
          {direction: 'left', color, active: false, count: 3},
          {direction: 'right', color, active: true, count: 3}
        ]);
      });

      it('should draw both arrows active on a middle page', async function() {
        const chart = createArrowChart({});
        await clickButton(chart, 'next');

        expect(chart.legend.navigation.page).toBe(1);
        expect(chart.legend.navigation.totalPages).toBeGreaterThan(2);
        expect(drawnArrows(chart)).toEqual([
          {direction: 'left', color, active: true, count: 3},
          {direction: 'right', color, active: true, count: 3}
        ]);
      });

      it('should draw the next arrow inactive on the last page', async function() {
        const chart = createArrowChart({});
        await goToLastPage(chart);

        expect(drawnArrows(chart)).toEqual([
          {direction: 'left', color, active: true, count: 3},
          {direction: 'right', color, active: false, count: 3}
        ]);
      });

      it('should turn the sideways arrows around for rtl', function() {
        const chart = createArrowChart({rtl: true});

        expect(drawnArrows(chart)).toEqual([
          {direction: 'right', color, active: false, count: 3},
          {direction: 'left', color, active: true, count: 3}
        ]);
      });

      it('should point the arrows up and down when a page has several rows', function() {
        for (const rtl of [false, true]) {
          const chart = createArrowChart({rtl, navigation: {maxLines: 2}});

          expect(drawnArrows(chart), `rtl ${rtl}`).toEqual([
            {direction: 'up', color, active: false, count: 3},
            {direction: 'down', color, active: true, count: 3}
          ]);
        }
      });

      it('should point the arrows of a vertical legend along the pages', function() {
        const one = createArrowChart({position: 'right', navigation: {maxLines: 1}});
        expect(drawnArrows(one).map((arrow) => arrow.direction)).toEqual(['up', 'down']);

        const several = createChart({position: 'right', navigation: {display: true, maxLines: 2}}, makeLabels(60), {width: 800, height: 150});
        expect(drawnArrows(several).map((arrow) => arrow.direction)).toEqual(['left', 'right']);
      });
    });
  });
});
