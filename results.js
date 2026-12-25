(() => {
  const el = id => document.getElementById(id);
  function choices(id, labels, select) {
    const buttons = labels.map((label, index) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
        select(index);
      };
      return button;
    });
    el(id).replaceChildren(...buttons);
    buttons[0].click();
  }
  function options(id, names) {
    el(id).replaceChildren(...names.map((name,i) => new Option(name,i)));
  }

  const methods = ['WorldMirror', 'GPT-6 Astra', 'RoLA', 'RoboSnap'];
  const keys = ['ours','gpt6','rola','robosnap'];
  const pane = el('splitPane');
  const handle = pane.querySelector('input');
  handle.oninput = () => pane.style.setProperty('--split', handle.value + '%');
  let model = 0;
  function syncImages() {
    const still = key => document.querySelector('[data-still="' + key + '"]');
    if (!still('gt').hasAttribute('src')) return;
    el('splitReal').src = still('gt').src;
    el('splitReal').alt = still('gt').alt;
    el('splitModel').src = still(keys[model]).src;
    el('splitModel').alt = methods[model] + ' reconstruction';
  }
  el('baseSwitch').addEventListener('scenechange', syncImages);
  choices('methodChoice', methods, i => {
    model = i;
    el('splitLabel').textContent = methods[i];
    syncImages();
  });
  choices('viewMode', ['Slider','Grid'], i => {
    pane.hidden = i === 1;
    el('baseStillBoard').hidden = !i;
  });

  // Column order follows Tables 2–4. Missing values stay unplotted.
  const measurements = {
    "appearance": [
      ["RoLA", "13.53", "0.587", "0.506", "0.206", "0.480"],
      ["RoboSnap", "10.30", "0.483", "0.641", "0.209", "0.532"],
      ["GPT-6 Astra", "11.90", "0.515", "0.606", "0.299", "0.472"],
      ["WorldMirror", "13.57", "0.570", "0.427", "0.168", "0.570"]
    ],
    "layout": [
      ["RoLA", "0.232", "30.65", "0.814", "0.542"],
      ["RoboSnap", "0.313", "27.79", "0.644", "0.583"],
      ["SimFoundry", "0.169", "19.54", "0.627", "0.507"],
      ["GPT-6 Astra", "0.598", "8.72", "0.552", "0.331"],
      ["WorldMirror", "0.469", "9.66", "0.557", "0.219"]
    ],
    "motion-replay": [
      ["RoLA", "24.70", "40.80", "53.00", "10.30", "–", "–"],
      ["GPT-6 Astra", "11.17", "21.98", "81.30", "10.82", "0.653", "40%"],
      ["WorldMirror", "1.79", "5.83", "10.90", "1.64", "0.873", "100%"]
    ],
  };
  const groups = [
    ['appearance', ['PSNR ↑','SSIM ↑','LPIPS ↓','DISTS ↓','Aesthetic ↑'], 2,
     'Across ten exterior views, WorldMirror has the lowest LPIPS and DISTS. RoLA leads on SSIM.', 'Compare first frames', '#baselines'],
    ['layout', ['IoU ↑','Position error ↓','Relative vector error ↓','Relative distance error ↓'], 3,
     'WorldMirror best preserves relative distances. GPT-6 Astra has the highest overlap and lowest position error.', 'Inspect the 3D scenes', '#scene3d'],
    ['motion-replay', ['Displacement (cm) ↓','Final error (cm) ↓','Direction (°) ↓','DTW (cm) ↓','Contact F1 ↑','Success rate ↑'], 0,
     'In Isaac Sim, WorldMirror replays all evaluated trajectories successfully with a contact F1 of 0.873.', 'Watch the replays', '#replay']
  ];
  choices('measureGroup', ['Appearance','Layout','Replay'], i => {
    const [id, labels, initial, finding, link, url] = groups[i];
    const metric = el('measure');
    options('measure', labels);
    metric.selectedIndex = initial;
    el('finding').textContent = finding;
    el('exampleLink').textContent = link + ' ↗';
    el('exampleLink').href = url;
    metric.onchange = () => {
      const col = metric.selectedIndex;
      const lower = labels[col].endsWith('↓');
      el('direction').textContent = lower ? 'Lower is better' : 'Higher is better';
      const rows = measurements[id].map(([name, ...values]) => ({
        name, value: values[col], ours: name === 'WorldMirror'
      }));
      el('score').dataset.label = 'WorldMirror · ' + labels[col].slice(0,-2);
      el('score').textContent = rows.find(row => row.ours).value;
      const max = Math.max(...rows.map(row => parseFloat(row.value) || 0));
      el('bars').replaceChildren(...rows.map(row => {
        const line = document.createElement('div');
        line.className = row.ours ? 'result-line ours' : 'result-line';
        const track = document.createElement('i');
        track.style.setProperty('--length', (parseFloat(row.value) || 0) / max * 100 + '%');
        const value = document.createElement('b');
        value.textContent = row.value;
        line.append(row.name,track,value);
        return line;
      }));
    };
    metric.onchange();
  });
  // Show individual panels of the original figures without duplicating assets.
  function frame(img, src, width, x, y, w, h, alt) {
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = alt;
    img.parentElement.style.aspectRatio = w + '/' + h;
    img.style.width = width / w * 100 + '%';
    img.style.left = -x / w * 100 + '%';
    img.style.top = -y / h * 100 + '%';
  }
  const stages = [
    ['Demonstration','The robot places the yellow block on the stack.',623,78,'Recorded target'],
    ['First replay','Without feedback, the block stays on the table. Final error is 33.86 cm.',47,958,'One pass · final frame'],
    ['Refinement','The router uses feedback from the failed replay to revise the scene before replaying the trajectory.',623,435,'WorldMirror · initial frame'],
    ['Final replay','The block reaches the stack. After four replay iterations, final error falls to 2.34 cm.',623,958,'WorldMirror · final frame']
  ];
  choices('stages', stages.map(s => s[0]), i => {
    const [title,desc,x,y,caption] = stages[i];
    frame(el('caseImage').firstElementChild,'failure_case_diagnosis.png',1135,x,y,467,227,caption);
    el('caseCaption').textContent = caption;
    [...el('stages').children].forEach((button,j) => {
      button.textContent = '0' + (j+1) + '   ' + stages[j][0];
      if (i === j) {
        const note = document.createElement('span');
        note.textContent = desc;
        button.append(note);
      }
    });
  });

  const time = el('timeControl').querySelector('input');
  const [real,sim] = document.querySelectorAll('.sample-pair img');
  const zoom = el('frameZoom');
  zoom.querySelector('button').onclick = () => zoom.close();
  zoom.onclick = event => { if (event.target === zoom) zoom.close(); };
  for (const img of [real,sim]) {
    img.parentElement.onclick = () => {
      const view = zoom.querySelector('.sample');
      view.replaceChildren(img.cloneNode());
      view.style.aspectRatio = img.parentElement.style.aspectRatio;
      zoom.setAttribute('aria-label', img.alt);
      zoom.showModal();
    };
  }
  choices('galleryMode',['Scene fidelity','Wrist replay'], wrist => {
    options('caseSelect',wrist ? ['Pick up a fork','Lift a pot lid','Open a drawer'] : ['Sink','Blocks','Pot','Pen']);
    options('modelSelect',wrist ? methods.slice(0,2) : methods);
    el('timeControl').hidden = !wrist;
    const src = wrist ? 'wrist_timeline.png' : '4scene_methods.png';
    el('fullPlate').dataset.figureSrc = src;
    el('fullPlate').dataset.alt = wrist ? 'Wrist replay timeline' : 'Scene comparisons';
    function draw() {
      const scene = el('caseSelect').selectedIndex;
      const method = el('modelSelect').selectedIndex;
      el('modelName').textContent = methods[method];
      el('timeControl').querySelector('span').textContent = 'Frame ' + (+time.value + 1) + ' / 6';
      [real,sim].forEach((img,i) => {
        const alt = (i ? methods[method] : 'Real') + ' · ' + el('caseSelect').selectedOptions[0].text;
        if (wrist) frame(img,src,3237,279+492*time.value,72+918*scene+i*(2-method)*276,480,270,alt);
        else frame(img,src,3940,18+i*(4-method)*784,82+448*scene,768,432,alt);
      });
    }
    el('caseSelect').onchange = el('modelSelect').onchange = time.oninput = draw;
    draw();
  });
})();
