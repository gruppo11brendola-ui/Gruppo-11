function routeStages(value) {
  return value.split(/\s*(?:→|->|;|\n)\s*/).map(stage => stage.trim()).filter(Boolean);
}

function createRouteDiagram(stages) {
  const figure = document.createElement('figure');
  figure.className = 'shared-route';
  const map = document.createElement('div');
  map.className = 'shared-route-map';
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = Math.max(175, stages.length * 52);
  canvas.setAttribute('aria-hidden', 'true');
  map.style.aspectRatio = canvas.width + ' / ' + canvas.height;
  map.append(canvas);
  figure.append(map);
  const caption = document.createElement('figcaption');
  caption.textContent = 'Schema delle tappe · Tocca un numero per vedere la tappa.';
  const detail = document.createElement('p');
  detail.setAttribute('aria-live', 'polite');
  const list = document.createElement('ol');
  const positions = stages.map((_, index) => [
    stages.length === 1 ? 350 : 75 + 550 * index / (stages.length - 1),
    canvas.height * [0.62, 0.39, 0.55, 0.29][index % 4]
  ]);
  const buttons = [];
  stages.forEach((stage, index) => {
    const item = document.createElement('li');
    item.textContent = stage;
    list.append(item);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = index + 1;
    button.setAttribute('aria-label', 'Tappa ' + (index + 1) + ': ' + stage);
    button.style.left = positions[index][0] / canvas.width * 100 + '%';
    button.style.top = positions[index][1] / canvas.height * 100 + '%';
    button.onclick = () => {
      detail.textContent = 'Tappa ' + (index + 1) + ' · ' + stage;
      buttons.forEach((marker, position) => marker.setAttribute('aria-pressed', String(position === index)));
    };
    buttons.push(button);
    map.append(button);
  });
  buttons[0]?.click();
  figure.append(caption, detail, list);
  const drawing = canvas.getContext('2d');
  if (drawing) {
    drawing.fillStyle = '#ecebdc';
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.strokeStyle = '#d1d4bc';
    drawing.lineWidth = 2;
    for (let y = -25; y < canvas.height; y += 24) {
      drawing.beginPath();
      drawing.moveTo(0, y + 45);
      drawing.bezierCurveTo(170,y - 55, 410,y + 110, 700,y - 10);
      drawing.stroke();
    }
    drawing.beginPath();
    positions.forEach(([x, y], index) => {
      if (!index) drawing.moveTo(x, y);
      else {
        const [px, py] = positions[index - 1];
        const middle = (x + px) / 2;
        drawing.bezierCurveTo(middle,py,middle,y,x,y);
      }
    });
    drawing.lineJoin = 'round';
    drawing.strokeStyle = '#423b28';
    drawing.lineWidth = 13;
    drawing.stroke();
    drawing.strokeStyle = '#f2ce42';
    drawing.lineWidth = 8;
    drawing.stroke();
  }
  return figure;
}
