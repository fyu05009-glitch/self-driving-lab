/* 驶向未来 · 无人驾驶汽车交互科普
   所有识别、预测、决策与控制动画均为教学模拟，不代表真实产品能力。 */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInCubic = t => Math.pow(clamp(t, 0, 1), 3);
  const easeInOutCubic = t => {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ESCAPES[ch]);
  const icon = (name, extra = '') => `<svg class="icon ${extra}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const motion = () => (reduceMotion ? 'auto' : 'smooth');

  function setIcon(svgOrUse, name) {
    if (!svgOrUse) return;
    svgOrUse.setAttribute('href', `#i-${name}`);
  }

  /* ---------- 通用：导航、阅读进度、出现动画 ---------- */
  document.documentElement.classList.add('reveal-ready');
  const header = $('#siteHeader');
  const scrollProgress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  const revealItems = $$('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  function updateOnScroll() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 18);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 620);
    if (scrollProgress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.style.width = `${max > 0 ? clamp(y / max, 0, 1) * 100 : 0}%`;
    }
  }
  window.addEventListener('scroll', updateOnScroll, { passive: true });
  window.addEventListener('resize', updateOnScroll);

  if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: motion() }));

  const menuToggle = $('#menuToggle');
  const mobileNav = $('#mobileNav');
  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    document.body.classList.toggle('menu-open', open);
    if (open) {
      const firstLink = $('a', mobileNav);
      if (firstLink) {
        window.setTimeout(() => firstLink.focus({ preventScroll: true }), 80);
      }
    }
  }
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => setMenu(!mobileNav.classList.contains('is-open')));
    $$('a', mobileNav).forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        setMenu(false);
        menuToggle.focus({ preventScroll: true });
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980 && mobileNav.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ---------- 01 原理：AI 学员成长日志选项卡 ---------- */
  const learnTabs = $$('.learn-tab');
  const learnPanels = $$('.learn-panel');
  function selectLearnTab(target) {
    learnTabs.forEach(tab => {
      const active = tab === target;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    learnPanels.forEach(panel => {
      const active = panel.dataset.learnPanel === target.dataset.learnStep;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }
  learnTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectLearnTab(tab));
    tab.addEventListener('keydown', event => {
      let next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % learnTabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + learnTabs.length) % learnTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = learnTabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      selectLearnTab(learnTabs[next]);
      learnTabs[next].focus();
    });
  });

  /* ---------- 02 流程：五阶段数据流 ---------- */
  const flowData = [
    {
      step: '阶段 01 / 05 · 输入', title: '传感器采集', tag: '输入',
      lead: '车辆全身都是“感官”：它们把光、无线电回波和车轮运动，变成计算机能读的数据。',
      points: [
        ['输入', '光、无线电回波、车轮脉冲、卫星定位信号'],
        ['处理', '摄像头、激光雷达、毫米波雷达等持续采样，并完成时间同步与标定'],
        ['输出', '带时间戳的图像、点云、回波与车辆运动数据']
      ],
      note: '传感器彼此互补：摄像头擅长“看懂”，激光雷达擅长“量准”，毫米波雷达擅长“测速”。'
    },
    {
      step: '阶段 02 / 05 · 理解', title: '感知', tag: '理解',
      lead: '把原始数据翻译成有意义的世界模型：路上有什么、在哪里、正往哪里动。',
      points: [
        ['输入', '图像、点云、雷达回波等多源数据'],
        ['处理', '检测目标、估计距离与速度，再通过多传感器融合互相校验'],
        ['输出', '目标列表：类别、位置、速度、朝向与可行驶区域']
      ],
      note: '感知不是“看见就结束”。雨雾、逆光或遮挡都可能造成漏检，因此需要融合与冗余。'
    },
    {
      step: '阶段 03 / 05 · 预判', title: '预测', tag: '预判',
      lead: '道路上的其他交通参与者不会完全按剧本走。系统要估计他们接下来可能做什么。',
      points: [
        ['输入', '目标的历史轨迹、当前位置、速度，以及道路结构'],
        ['处理', '结合交通规则与历史模式，推断未来几秒的可能轨迹和概率'],
        ['输出', '带不确定性的预测：例如“行人可能继续横穿，也可能停下”']
      ],
      note: '预测始终是概率，不是预言。遇到行人、路口等不确定场景，系统要预留更多安全余量。'
    },
    {
      step: '阶段 04 / 05 · 选择', title: '规划决策', tag: '选择',
      lead: '知道“可能会发生什么”之后，系统要在安全、法规、舒适与通行效率之间做取舍。',
      points: [
        ['输入', '感知结果、预测轨迹、地图、交通规则与乘客舒适目标'],
        ['处理', '比较候选行为，在“安全第一”的约束下选出一条平稳、可执行的轨迹'],
        ['输出', '目标轨迹：路径、期望速度，以及必要的让行或停车决策']
      ],
      note: '斑马线前有行人：稳妥的选择是减速停车让行，而不是把希望寄托在行人会躲开上。'
    },
    {
      step: '阶段 05 / 05 · 输出', title: '线控执行', tag: '输出',
      lead: '轨迹还只是“想法”。要把它变成真实动作，需要底盘上的线控系统协同工作。',
      points: [
        ['输入', '期望轨迹、速度与加减速指令'],
        ['处理', '转向、驱动与制动控制器高频调节，让车轮和制动力紧跟目标'],
        ['输出', '方向盘转角、电机扭矩与制动压力；车辆运动又被传感器重新采集']
      ],
      note: '执行并非终点：新的位置与速度会回到传感器，下一轮“感知—决策—控制”随即开始。'
    }
  ];

  const flowTabs = $$('.flow-tab, .flow-node');
  const flowDetail = $('#flowDetail');
  const flowPlay = $('#flowPlay');
  const flowPlayText = $('#flowPlayText');
  let flowIndex = 0;
  let flowAuto = false;
  let flowTimer = 0;

  function renderFlow(index, focusTab = false) {
    flowIndex = (index + flowData.length) % flowData.length;
    const stage = flowData[flowIndex];
    flowTabs.forEach((tab, i) => {
      const active = i === flowIndex;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    if (flowDetail) {
      flowDetail.setAttribute('aria-labelledby', `flowTab${flowIndex}`);
      flowDetail.innerHTML = `
        <div class="flow-detail-lead">
          <span class="flow-detail-step">${esc(stage.step)}</span>
          <h3>${esc(stage.title)}</h3>
          <p>${esc(stage.lead)}</p>
        </div>
        <div class="flow-detail-points">
          ${stage.points.map(([label, text]) => `<div><span>${esc(label)}</span><p>${esc(text)}</p></div>`).join('')}
        </div>
        <div class="flow-detail-note">${icon('info')}<p>${esc(stage.note)}</p></div>`;
      flowDetail.classList.remove('is-swapping');
      void flowDetail.offsetWidth;
      flowDetail.classList.add('is-swapping');
    }
    if (focusTab && flowTabs[flowIndex]) flowTabs[flowIndex].focus();
  }

  function updateFlowPlay() {
    if (!flowPlay) return;
    flowPlay.setAttribute('aria-pressed', String(flowAuto));
    if (flowPlayText) flowPlayText.textContent = flowAuto ? '暂停自动播放' : '播放数据流';
    const use = flowPlay.querySelector('use');
    if (use) setIcon(use, flowAuto ? 'pause' : 'play');
  }
  function stopFlow() {
    flowAuto = false;
    window.clearInterval(flowTimer);
    flowTimer = 0;
    updateFlowPlay();
  }
  function startFlow() {
    flowAuto = true;
    updateFlowPlay();
    flowTimer = window.setInterval(() => renderFlow(flowIndex + 1), 4200);
  }
  flowTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      stopFlow();
      renderFlow(index);
    });
    tab.addEventListener('keydown', event => {
      let next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % flowTabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + flowTabs.length) % flowTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = flowTabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      stopFlow();
      renderFlow(next, true);
    });
  });
  if (flowPlay) {
    flowPlay.addEventListener('click', () => {
      if (flowAuto) stopFlow();
      else startFlow();
    });
  }
  updateFlowPlay();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && flowAuto) stopFlow();
  });

  /* ---------- 03 感知：多传感器融合工作台 ---------- */
  const WEATHER_INFO = {
    clear: {
      label: '白天晴朗',
      hint: '光线充足：摄像头能读懂标志和行人，三种传感器可以互相校验。',
      statusClass: ''
    },
    night: {
      label: '夜间 · 低照度',
      hint: '光线不足：摄像头对深色衣物行人的识别变弱；激光雷达与毫米波雷达不受照度影响。',
      statusClass: 'is-night'
    },
    fog: {
      label: '雨雾 · 能见度低',
      hint: '雨雾会散射光线、衰减激光：摄像头和激光雷达受影响，毫米波雷达仍能稳定测距、测速。',
      statusClass: 'is-fog'
    }
  };

  const SENSORS = {
    camera: { name: '摄像头', icon: 'camera' },
    lidar: { name: '激光雷达', icon: 'lidar' },
    radar: { name: '毫米波雷达', icon: 'radar' }
  };

  const TARGETS = [
    { id: 'lead', name: '前车', icon: 'car-side', metric: '约 18 m · 同向行驶', box: [313, 86, 74, 104], cameraBox: [322, 101, 56, 78], short: '前车' },
    { id: 'ped', name: '行人', icon: 'walk', metric: '约 12 m · 横穿意图', box: [379, 236, 60, 66], cameraBox: [391, 251, 35, 42], short: '行人' },
    { id: 'cyclist', name: '骑行者', icon: 'bike', metric: '约 9 m · 侧向移动', box: [437, 292, 54, 80], cameraBox: [441, 297, 44, 70], short: '骑行者' },
    { id: 'sign', name: '限速标志', icon: 'sign', metric: '限速 40 km/h', box: [66, 150, 58, 70], cameraBox: null, short: '限速标志' }
  ];

  // 教学用预设规则：每种传感器在不同天气下“看得到”哪些目标。
  const SENSOR_MATRIX = {
    clear: {
      camera: ['lead', 'ped', 'cyclist', 'sign'],
      lidar: ['lead', 'ped', 'cyclist'],
      radar: ['lead', 'ped', 'cyclist']
    },
    night: {
      camera: ['lead', 'cyclist'],
      lidar: ['lead', 'ped', 'cyclist'],
      radar: ['lead', 'ped', 'cyclist']
    },
    fog: {
      camera: ['lead'],
      lidar: ['ped', 'cyclist'],
      radar: ['lead', 'ped', 'cyclist']
    }
  };

  const perception = {
    weather: 'clear',
    sensors: { camera: true, lidar: true, radar: true }
  };
  const perceptionSvg = $('#perceptionSvg');
  const pDetections = $('#pDetections');
  const objectList = $('#objectList');
  const detectedCount = $('#detectedCount');
  const perceptionRisk = $('#perceptionRisk');
  const weatherHint = $('#weatherHint');
  const sceneWeatherLabel = $('#sceneWeatherLabel');

  function perceptionState() {
    const active = Object.keys(perception.sensors).filter(key => perception.sensors[key]);
    const matrix = SENSOR_MATRIX[perception.weather];
    const sources = {};
    TARGETS.forEach(target => { sources[target.id] = []; });
    active.forEach(sensor => matrix[sensor].forEach(id => {
      if (!sources[id].includes(sensor)) sources[id].push(sensor);
    }));
    return { active, sources };
  }

  function renderPerception() {
    const { active, sources } = perceptionState();
    const info = WEATHER_INFO[perception.weather];

    // 天气控件与图层
    $$('#weatherControl [data-weather]').forEach(button => {
      const isActive = button.dataset.weather === perception.weather;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    if (perceptionSvg) perceptionSvg.dataset.weather = perception.weather;
    if (sceneWeatherLabel) {
      sceneWeatherLabel.textContent = info.label;
      sceneWeatherLabel.classList.remove('is-night', 'is-fog');
      if (info.statusClass) sceneWeatherLabel.classList.add(info.statusClass);
    }
    if (weatherHint) weatherHint.textContent = info.hint;
    $$('[data-sensor-layer]', perceptionSvg).forEach(layer => {
      layer.hidden = !perception.sensors[layer.dataset.sensorLayer];
    });

    // 传感器开关
    $$('#perceptionLab .sensor-toggle').forEach(button => {
      const on = perception.sensors[button.dataset.sensor];
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-checked', String(on));
      const stateText = $('.state-text', button);
      if (stateText) stateText.textContent = on ? '开启' : '关闭';
    });

    // 融合识别框：只画“被至少一个已开启传感器识别”的目标；漏检用虚线标出真值位置。
    if (pDetections) {
      const parts = [];
      TARGETS.forEach(target => {
        const firstSource = sources[target.id][0];
        const detected = sources[target.id].length > 0;
        const cameraOnly = detected && sources[target.id].every(s => s === 'camera');
        const box = cameraOnly && target.cameraBox ? target.cameraBox : target.box;
        const [x, y, w, h] = box;
        const tagText = detected ? `${target.short} · 已识别` : `漏检 · ${target.short}`;
        const tagWidth = tagText.length * 14 + 34;
        const tagX = clamp(x, 4, 616 - tagWidth);
        const tagY = y - 29 < 4 ? y + h + 5 : y - 29;
        parts.push(`
          <g class="p-det" data-target="${target.id}">
            ${detected ? `<rect class="p-det-ping" x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="10"></rect>` : ''}
            <rect class="p-det-box${detected ? '' : ' is-miss'}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"></rect>
            ${detected
              ? `<rect class="p-det-tag-bg" x="${tagX}" y="${tagY}" width="${tagWidth}" height="24" rx="6"></rect>
                 <circle class="p-det-dot" cx="${tagX + 12}" cy="${tagY + 12}" r="3"></circle>
                 <text class="p-det-tag-text" x="${tagX + 20}" y="${tagY + 17}">${esc(tagText)}</text>`
              : `<rect class="p-det-tag-bg is-miss" x="${tagX}" y="${tagY}" width="${tagWidth}" height="24" rx="6"></rect>
                 <circle class="p-det-dot is-miss" cx="${tagX + 12}" cy="${tagY + 12}" r="3"></circle>
                 <text class="p-det-tag-text is-miss" x="${tagX + 20}" y="${tagY + 17}">${esc(tagText)}</text>
                 <circle class="p-det-miss-ring" cx="${(x + w / 2).toFixed(1)}" cy="${(y + h / 2).toFixed(1)}" r="${(Math.max(w, h) / 2 + 13).toFixed(1)}"></circle>`}
          </g>`);
      });
      pDetections.innerHTML = parts.join('');
    }

    // 结果卡片
    if (objectList) {
      objectList.innerHTML = TARGETS.map(target => {
        const src = sources[target.id];
        const detected = src.length > 0;
        return `
          <li class="object-card${detected ? '' : ' is-missed'}">
            <span class="object-icon">${icon(target.icon)}</span>
            <div class="object-main">
              <div class="object-head"><strong>${esc(target.name)}</strong><span class="object-metric">${detected ? esc(target.metric) : '未进入融合结果'}</span></div>
              ${detected
                ? `<div class="object-sources">${src.map(s => `<span class="source-chip sensor-${s}">${SENSORS[s].name}</span>`).join('')}</div>`
                : `<span class="miss-flag">漏检</span><span class="miss-text">没有任何已开启的传感器识别到它。</span>`}
            </div>
          </li>`;
      }).join('');
    }

    const recognized = TARGETS.filter(target => sources[target.id].length > 0);
    if (detectedCount) detectedCount.textContent = String(recognized.length);

    if (perceptionRisk) {
      perceptionRisk.classList.remove('is-empty', 'is-warn', 'is-danger', 'is-success');
      let riskIcon = 'info';
      let riskText = '';
      if (active.length === 0) {
        perceptionRisk.classList.add('is-empty');
        riskIcon = 'eye';
        riskText = '所有传感器都已关闭，没有任何目标进入融合结果。车辆无法“看见”道路，请至少开启一种传感器。';
      } else if (sources.ped.length === 0) {
        perceptionRisk.classList.add('is-danger');
        riskIcon = 'x';
        riskText = '危险：横穿的行人没有被任何已开启的传感器识别！感知不完整，系统无法为这个最需要保护的目标提前让行。';
      } else {
        const missedActive = recognized.filter(target => ['lead', 'cyclist'].includes(target.id)).length < 2 || !recognized.some(t => t.id === 'lead' || t.id === 'cyclist');
        const missedMoving = recognized.filter(target => ['lead', 'ped', 'cyclist'].includes(target.id)).length < 3;
        if (missedMoving) {
          perceptionRisk.classList.add('is-danger');
          riskIcon = 'info';
          const names = TARGETS.filter(t => !sources[t.id].length && ['lead', 'cyclist'].includes(t.id)).map(t => t.name);
          riskText = `风险：${names.join('、') || '运动目标'}没有被识别，融合结果遗漏了道路上的运动参与者。换一种天气，或打开更合适的传感器试试。`;
        } else if (sources.sign.length === 0) {
          perceptionRisk.classList.add('is-warn');
          riskIcon = 'info';
          riskText = '注意：前车、行人、骑行者都已被识别，但限速标志没有进入融合结果。只靠当前传感器，可能读不到限速信息。';
        } else if (active.length === 1 && active[0] === 'camera') {
          perceptionRisk.classList.add('is-warn');
          riskIcon = 'info';
          riskText = '这一刻目标都识别到了，但只有摄像头在工作：一旦逆光、夜间或雨雾，感知就可能失效。多一种传感器，多一层冗余。';
        } else if (active.length === 1) {
          perceptionRisk.classList.add('is-warn');
          riskIcon = 'info';
          riskText = `所有目标均已识别，但目前只依赖${SENSORS[active[0]].name}这一种传感器，缺少交叉校验与冗余。`;
        } else {
          perceptionRisk.classList.add('is-success');
          riskIcon = 'check';
          riskText = '4 个目标全部进入融合结果。不同传感器互相校验，让感知更完整、更可靠。';
        }
      }
      const use = perceptionRisk.querySelector('use');
      if (use) setIcon(use, riskIcon);
      const span = perceptionRisk.querySelector('span');
      if (span) span.textContent = riskText;
    }
  }

  $$('#weatherControl [data-weather]').forEach(button => {
    button.addEventListener('click', () => {
      perception.weather = button.dataset.weather;
      renderPerception();
    });
  });
  $$('#perceptionLab .sensor-toggle').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.sensor;
      perception.sensors[key] = !perception.sensors[key];
      renderPerception();
    });
  });
  const perceptionReset = $('#perceptionReset');
  if (perceptionReset) {
    perceptionReset.addEventListener('click', () => {
      perception.weather = 'clear';
      perception.sensors = { camera: true, lidar: true, radar: true };
      renderPerception();
    });
  }
  renderPerception();

  /* ---------- 04 决策：路口决策挑战 ---------- */
  function actorCar(x, y, angle, options = {}) {
    const {
      scale = 0.46,
      body = '#cdf65a',
      glass = '#10241c',
      roof = '#183327',
      tail = '#8e3a2b',
      brake = false
    } = options;
    const tailColor = brake ? '#ff5a3c' : tail;
    const glow = brake
      ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})">
          <g class="d-brake-glow"><circle cx="-21" cy="48" r="13" fill="#ff5a3c" opacity=".3"></circle><circle cx="21" cy="48" r="13" fill="#ff5a3c" opacity=".3"></circle></g>
        </g>`
      : '';
    return `${glow}
      <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})"
         style="--car-body:${body};--car-glass:${glass};--car-roof:${roof};--tail-light:${tailColor};--head-light:#fff5c0">
        <use href="#top-car" x="-56" y="-74" width="112" height="148"></use>
      </g>`;
  }

  function actorPed(x, y, phase = 0) {
    const swing = Math.sin(phase) * 17;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <ellipse cx="0" cy="15" rx="15" ry="6" fill="rgba(0,0,0,.28)"></ellipse>
      <g transform="rotate(${swing.toFixed(1)} 0 1)"><rect x="-7" y="1" width="6" height="16" rx="3" fill="#ffcf7a"></rect></g>
      <g transform="rotate(${(-swing).toFixed(1)} 0 1)"><rect x="1" y="1" width="6" height="16" rx="3" fill="#ffcf7a"></rect></g>
      <ellipse cx="0" cy="0" rx="12" ry="8" fill="#ff8a63"></ellipse>
      <circle cx="0" cy="-8" r="6.5" fill="#ffd08a"></circle>
      <path d="M-5-12q5-5 10 0" fill="none" stroke="#1a3029" stroke-width="3" stroke-linecap="round"></path>
    </g>`;
  }

  function effectBadge(x, y, label, type, place = 'below') {
    const width = Math.max(92, Array.from(label).length * 13 + 26);
    const tagY = place === 'above' ? -88 : 58;
    return `<g class="d-effect is-${type}" transform="translate(${x} ${y})">
      <circle class="d-effect-ring d-effect-pulse" r="29"></circle>
      <circle class="d-effect-ring inner" r="21"></circle>
      <circle class="d-effect-core" r="13"></circle>
      <path class="d-effect-symbol" d="${type === 'safe' ? 'M-5 0l3.5 3.5 7-7.5' : 'M-4-4l8 8M4-4l-8 8'}"></path>
      <g transform="translate(${-width / 2} ${tagY})">
        <rect class="d-effect-tag-bg" width="${width}" height="28" rx="8"></rect>
        <text class="d-effect-text" x="${width / 2}" y="18.5">${esc(label)}</text>
      </g>
    </g>`;
  }

  function mapPill(x, y, label, width = 172) {
    return `<g transform="translate(${x} ${y})">
      <rect class="d-map-pill-bg" width="${width}" height="27" rx="13.5"></rect>
      <circle cx="15" cy="13.5" r="3" fill="#cdf65a"></circle>
      <text class="d-map-pill-text" x="25" y="17.8">${esc(label)}</text>
    </g>`;
  }

  function s1Base() {
    const stripes = Array.from({ length: 10 }, (_, i) => 214 + i * 19)
      .map(x => `<rect x="${x}" y="246" width="11" height="52" rx="2"></rect>`).join('');
    return `<g>
      <rect x="18" y="26" width="138" height="164" rx="17" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="32" y="40" width="110" height="136" rx="11" fill="#152d24"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M47 61h47M47 76h78M47 91h33M47 106h62M47 121h40"></path></g>
      <rect x="458" y="26" width="138" height="164" rx="17" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="472" y="40" width="110" height="136" rx="11" fill="#152d24"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M487 61h32M487 76h68M487 91h45M487 106h24M487 121h58"></path></g>
      <rect x="18" y="334" width="138" height="120" rx="17" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="32" y="348" width="110" height="92" rx="11" fill="#152d24"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M47 368h48M47 383h30M47 398h64M47 413h38"></path></g>
      <rect x="458" y="334" width="138" height="120" rx="17" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="472" y="348" width="110" height="92" rx="11" fill="#152d24"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M487 368h28M487 383h58M487 398h42M487 413h24"></path></g>
      <rect x="168" y="0" width="37" height="480" fill="#132b22"></rect>
      <rect x="415" y="0" width="43" height="480" fill="#132b22"></rect>
      <g fill="#1d4436" stroke="#2e5946" stroke-width="1"><circle cx="186" cy="50" r="13"></circle><circle cx="437" cy="50" r="13"></circle><circle cx="185" cy="436" r="12"></circle><circle cx="436" cy="338" r="12"></circle></g>
      <rect x="205" y="0" width="210" height="480" fill="#1b3029"></rect>
      <path d="M205 0V480M415 0V480" stroke="#365a49" stroke-width="1.5"></path>
      <path d="M310 0V222M310 342V480" stroke="#f3f0e7" stroke-width="2.5" stroke-dasharray="17 16" opacity=".27"></path>
      <path d="M214 0V480M406 0V480" stroke="#f3f0e7" stroke-width="1.5" opacity=".2"></path>
      <g fill="#f3f0e7" opacity=".3">${stripes}</g>
      <rect x="318" y="318" width="88" height="5" rx="2.5" fill="#f3f0e7" opacity=".55"></rect>
      <text x="360" y="365" text-anchor="middle" class="d-road-mark">车让人</text>
      <path d="M252 170V127M244 136l8-10 8 10" fill="none" stroke="#f3f0e7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".25"></path>
      <text x="395" y="112" text-anchor="middle" class="d-lane-label">自车</text>
      <text x="232" y="205" text-anchor="middle" class="d-lane-label">对向</text>
      ${mapPill(28, 436, '场景 01 · 斑马线', 176)}
    </g>`;
  }

  function s2Base() {
    return `<g>
      <rect x="0" y="0" width="620" height="206" fill="#10261e"></rect>
      <rect x="24" y="22" width="128" height="111" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="166" y="30" width="178" height="103" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="358" y="20" width="96" height="113" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="468" y="28" width="128" height="105" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M41 51h60M41 66h36M41 81h80M186 56h62M186 71h112M186 86h42M380 48h48M380 63h30M380 78h54M488 55h74M488 70h44M488 85h64"></path></g>
      <rect x="0" y="143" width="620" height="63" fill="#163128"></rect>
      <path d="M0 143H620" stroke="#365a49" stroke-width="1.4"></path>
      <g fill="#1f4738" stroke="#2f5946" stroke-width="1"><circle cx="40" cy="174" r="12"></circle><circle cx="137" cy="181" r="8"></circle><circle cx="580" cy="176" r="12"></circle><circle cx="451" cy="181" r="7"></circle></g>
      <rect x="0" y="205" width="620" height="240" fill="#1b3029"></rect>
      <path d="M0 213H620M0 437H620" stroke="#567567" stroke-width="2" opacity=".7"></path>
      <path d="M0 325H620" stroke="#f3f0e7" stroke-width="2.4" stroke-dasharray="22 17" opacity=".3"></path>
      <g fill="none" stroke="#f3f0e7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".24">
        <path d="M44 382H88M78 374l10 8-10 8"></path><path d="M568 270H524M534 262l-10 8 10 8"></path>
      </g>
      <rect x="0" y="445" width="620" height="35" fill="#163128"></rect>
      <path d="M0 445H620" stroke="#365a49" stroke-width="1.4"></path>
      ${mapPill(24, 401, '场景 02 · 同向双车道', 186)}
    </g>`;
  }

  function s3Base() {
    const bottom = Array.from({ length: 10 }, (_, i) => 214 + i * 19)
      .map(x => `<rect x="${x}" y="344" width="11" height="30" rx="2"></rect>`).join('');
    const top = Array.from({ length: 10 }, (_, i) => 214 + i * 19)
      .map(x => `<rect x="${x}" y="119" width="11" height="28" rx="2"></rect>`).join('');
    const left = Array.from({ length: 8 }, (_, i) => 174 + i * 18)
      .map(y => `<rect x="162" y="${y}" width="32" height="10" rx="2"></rect>`).join('');
    const right = Array.from({ length: 8 }, (_, i) => 174 + i * 18)
      .map(y => `<rect x="426" y="${y}" width="32" height="10" rx="2"></rect>`).join('');
    return `<g>
      <rect x="0" y="165" width="620" height="164" fill="#1b3029"></rect>
      <rect x="206" y="0" width="208" height="480" fill="#1b3029"></rect>
      <rect x="24" y="24" width="128" height="107" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="42" y="42" width="92" height="70" rx="10" fill="#152d24"></rect>
      <rect x="468" y="24" width="128" height="107" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="486" y="42" width="92" height="70" rx="10" fill="#152d24"></rect>
      <rect x="24" y="352" width="128" height="102" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="42" y="368" width="92" height="68" rx="10" fill="#152d24"></rect>
      <rect x="468" y="352" width="128" height="102" rx="16" fill="#11261f" stroke="#254637" stroke-width="1.4"></rect>
      <rect x="486" y="368" width="92" height="68" rx="10" fill="#152d24"></rect>
      <g fill="none" stroke="#2a5040" stroke-width="1.5" stroke-linecap="round"><path d="M56 58h44M56 73h62M56 88h34M500 58h56M500 73h36M500 88h50M56 390h50M56 405h32M500 390h44M500 405h56"></path></g>
      <path d="M0 165H198M422 165H620M0 329H198M422 329H620M206 0V157M206 337V480M414 0V157M414 337V480" fill="none" stroke="#567567" stroke-width="2" opacity=".68"></path>
      <path d="M0 247H192M428 247H620M310 0V150M310 344V480" fill="none" stroke="#e8c36a" stroke-width="2.3" stroke-dasharray="15 14" opacity=".46"></path>
      <path d="M213 0V157M407 0V157M213 337V480M407 337V480" fill="none" stroke="#f3f0e7" stroke-width="1.4" opacity=".2"></path>
      <g fill="#f3f0e7" opacity=".3">${bottom}${top}${left}${right}</g>
      <rect x="316" y="386" width="90" height="5" rx="2.5" fill="#f3f0e7" opacity=".55"></rect>
      <path d="M360 452V247A50 50 0 0 0 310 197H138" fill="none" stroke="#cdf65a" stroke-width="2.2" stroke-dasharray="5 8" opacity=".6"></path>
      <path d="M150 188l-13 9 13 9" fill="none" stroke="#cdf65a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".8"></path>
      <text x="151" y="183" class="d-path-label">计划左转路径</text>
      <path d="M260 92V130M252 120l8 10 8-10" fill="none" stroke="#f3f0e7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".24"></path>
      <text x="360" y="462" text-anchor="middle" class="d-lane-label">自车 · 准备左转</text>
      ${mapPill(24, 430, '场景 03 · 无保护左转', 186)}
    </g>`;
  }

  function s3Pose(distance) {
    const straight1 = 205;
    const arc = (Math.PI * 50) / 2;
    if (distance <= straight1) return { x: 360, y: 452 - distance, angle: 0 };
    if (distance <= straight1 + arc) {
      const phi = (distance - straight1) / 50;
      return {
        x: 310 + 50 * Math.cos(phi),
        y: 247 - 50 * Math.sin(phi),
        angle: -(phi * 180) / Math.PI
      };
    }
    return { x: 310 - (distance - straight1 - arc), y: 197, angle: -90 };
  }

  function s1Frame(choice, t) {
    const key = choice ? choice.key : null;
    let ex = 362, ey = 440, ea = 0, px = 440, py = 272, oy = 155;
    let brake = false, effect = '';
    if (choice && choice.safe) {
      ey = 440 - 90 * easeOutCubic(clamp(t / 0.4, 0, 1));
      px = 440 - 250 * easeInOutCubic(clamp((t - 0.1) / 0.8, 0, 1));
      oy = 155 + 150 * easeInOutCubic(clamp(t / 0.68, 0, 1));
      brake = t > 0.04 && t < 0.94;
      if (t > 0.42) effect = effectBadge(280, 360, '停车让行', 'safe', 'below');
    } else if (key === 'A') {
      const u = clamp(t / 0.68, 0, 1);
      const e = easeInOutCubic(u);
      ex = lerp(362, 262, e);
      ey = lerp(440, 286, e);
      ea = -26 * easeInOutCubic(clamp(u / 0.62, 0, 1));
      px = 440 - 150 * easeInOutCubic(t);
      oy = 155 + 150 * e;
      brake = t > 0.06;
      if (u > 0.95) effect = effectBadge(264, 288, '对向冲突风险', 'danger', 'above');
    } else if (key === 'B') {
      const u = clamp(t / 0.77, 0, 1);
      ex = 356;
      ey = lerp(440, 302, easeInOutCubic(clamp(u / 0.82, 0, 1)));
      px = 440 - 118 * easeOutCubic(clamp(t, 0, 1));
      oy = 155 + 160 * easeInOutCubic(u);
      brake = false;
      if (u > 0.88) effect = effectBadge(350, 291, '行人碰撞风险', 'danger', 'above');
    }
    const actors = `${actorCar(258, oy, 180, { body: '#eeeee4' })}
      ${actorPed(px, py, t * Math.PI * 9)}
      ${actorCar(ex, ey, ea, { brake })}`;
    return { actors, effects: effect };
  }

  function s2Frame(choice, t) {
    const key = choice ? choice.key : null;
    let ex = 225, ey = 382, ea = 90, lx = 392, rx = 95, ry = 268;
    let brake = false, effect = '';
    if (choice && choice.safe) {
      lx = 392 + 30 * easeOutCubic(clamp(t / 0.6, 0, 1));
      ex = 225 + 72 * easeOutCubic(clamp(t / 0.62, 0, 1));
      rx = 95 + 260 * clamp(t, 0, 1);
      brake = t > 0.04;
      if (t > 0.3) effect = effectBadge(356, 350, '平稳制动', 'safe', 'above');
    } else if (key === 'A') {
      const u = clamp(t / 0.62, 0, 1);
      const lane = easeInOutCubic(clamp(u / 0.9, 0, 1));
      ex = lerp(225, 292, easeInOutCubic(u));
      ey = lerp(382, 268, lane);
      ea = 90 - 38 * Math.sin(Math.PI * clamp(u / 0.9, 0, 1));
      lx = 392 + 30 * easeOutCubic(clamp(t, 0, 1));
      rx = 95 + 260 * u;
      if (u > 0.95) effect = effectBadge(274, 268, '侧向碰撞风险', 'danger', 'above');
    } else if (key === 'C') {
      const u = clamp(t / 0.6, 0, 1);
      ex = lerp(225, 277, easeOutCubic(u));
      ey = lerp(382, 294, easeInOutCubic(u)) + Math.sin(u * Math.PI * 3) * 14 * (1 - 0.55 * u);
      ea = 90 - 24 * Math.sin(u * Math.PI * 2.2) * (1 - 0.4 * u);
      lx = 392 + 30 * easeOutCubic(clamp(t, 0, 1));
      rx = 95 + 260 * u;
      brake = true;
      if (u > 0.95) effect = effectBadge(282, 286, '车辆失控风险', 'danger', 'above');
    }
    const actors = `${actorCar(rx, ry, 90, { body: '#ffc266' })}
      ${actorCar(lx, 382, 90, { body: '#eeeee4', brake: true })}
      <g transform="translate(${lx.toFixed(1)} 337)">
        <rect x="-39" y="-14" width="78" height="24" rx="12" fill="#ffc266"></rect>
        <text x="0" y="3.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="#271b08">前车急刹</text>
      </g>
      ${actorCar(ex, ey, ea, { brake })}`;
    return { actors, effects: effect };
  }

  function s3Frame(choice, t) {
    const key = choice ? choice.key : null;
    let pose = s3Pose(0), oy = 50, brake = false, effect = '';
    if (choice && choice.safe) {
      pose = { x: 360, y: 452 - 34 * easeOutCubic(clamp(t / 0.28, 0, 1)), angle: 0 };
      oy = 50 + 250 * clamp(t, 0, 1);
      brake = t > 0.04 && t < 0.96;
      if (t > 0.32) effect = effectBadge(500, 252, '停车让行', 'safe', 'below');
    } else if (key === 'A') {
      const u = clamp(t / 0.6, 0, 1);
      pose = s3Pose(556 * 0.6 * u);
      oy = 50 + 150 * u;
      brake = t > 0.06;
      if (u > 0.95) effect = effectBadge(268, 200, '对向冲突风险', 'danger', 'above');
    } else if (key === 'B') {
      const u = clamp(t / 0.64, 0, 1);
      pose = s3Pose(275 * easeOutCubic(clamp(t / 0.3, 0, 1)));
      oy = 50 + 160 * u;
      brake = t > 0.04;
      if (u > 0.92) effect = effectBadge(300, 213, '路口冲突风险', 'danger', 'above');
    }
    const actors = `${actorCar(260, oy, 180, { body: '#eeeee4' })}
      ${actorCar(pose.x, pose.y, pose.angle, { brake })}`;
    return { actors, effects: effect };
  }

  const DECISION_SCENARIOS = [
    {
      id: 1,
      svgTitle: '模拟演示：斑马线前行人横穿，自车需要选择如何应对',
      svgDesc: '俯视直路，自车接近斑马线，一名行人从右侧横穿，对向车道有一辆车驶来。选择动作后可观看三秒推演。',
      sceneTag: '场景 1 · 行人横穿',
      kicker: '场景 01 · 你的决定',
      title: '斑马线前，行人突然迈步',
      brief: '你正以 30 km/h 接近斑马线，右侧一名行人没有看车，正低头横穿。此时你会怎么做？',
      facts: ['限速 40 km/h', '行人正在横穿', '对向有来车'],
      correct: 'C',
      caption: '场景 1 · 车辆接近斑马线，行人正在横穿',
      base: s1Base,
      frame: s1Frame,
      options: [
        {
          key: 'A', text: '立刻向左猛打方向，借对向车道绕过去', safe: false,
          head: '突然变道，把风险转嫁给了对向',
          outcome: '你猛打方向压过中心线，对向正好有车驶来，两车陷入侧面碰撞风险；行人也可能被突然的转向吓到。',
          principle: '避开眼前的风险，不能制造一个更大的风险。变道前必须确认目标车道安全，并给其他交通参与者留出反应时间。',
          caption: '推演结果：变道后与对向车辆发生冲突风险'
        },
        {
          key: 'B', text: '鸣笛示警并加速，抢在行人前面通过', safe: false,
          head: '加速抢行，把行人逼入危险',
          outcome: '车辆加速冲向斑马线，低头横穿的行人没有及时避让，双方在斑马线上出现碰撞风险。鸣笛不能代替制动。',
          principle: '行人正在斑马线上横穿时，车辆应当停车让行。鸣笛或加速抢行，都是把安全寄托在“别人会躲开”上。',
          caption: '推演结果：加速抢行，与横穿行人发生冲突风险'
        },
        {
          key: 'C', text: '立即平稳制动，在停止线前停车让行，观察后再走', safe: true,
          head: '稳稳停住，把安全留给行人',
          outcome: '你提前平稳制动，车辆在停止线前停住。行人从容通过斑马线，对向车辆也正常驶过。确认两侧安全后，再平稳起步。',
          principle: '在行人、路口等不确定场景中，提前减速、停车让行，能为自己和他人留出最大的安全余量。',
          caption: '推演结果：车辆在斑马线前停稳，行人安全通过'
        }
      ]
    },
    {
      id: 2,
      svgTitle: '模拟演示：同向双车道上前车急刹，左后方有快车接近',
      svgDesc: '俯视同向双车道，自车跟随前车，前车突然亮起刹车灯；左后方的快速车辆正在接近。选择动作后可观看三秒推演。',
      sceneTag: '场景 2 · 前车急刹',
      kicker: '场景 02 · 你的决定',
      title: '前车急刹，左后方有快车',
      brief: '你正以 50 km/h 跟随前车，左后方一辆轿车正在快速接近。前车突然亮起刹车灯，此时你会怎么做？',
      facts: ['同向双车道', '前车距离约 15 m', '左后方车辆快速接近'],
      correct: 'B',
      caption: '场景 2 · 前车亮起刹车灯，左后方快车正在接近',
      base: s2Base,
      frame: s2Frame,
      options: [
        {
          key: 'A', text: '立刻向左猛打方向，借左车道超过去', safe: false,
          head: '变道空间，已经被后车占住',
          outcome: '你刚向左切入，左后方快车正好到达，两车出现侧面碰撞风险。突然的转向也让车身姿态剧烈变化。',
          principle: '变道的前提是目标车道安全。遇到突发情况，先减速降低碰撞能量，再评估是否有安全的避让空间。',
          caption: '推演结果：向左变道后，与左后方快车发生冲突风险'
        },
        {
          key: 'B', text: '先平稳制动减速，稳住本车道，同时观察左后方', safe: true,
          head: '先减速，把最坏的后果变小',
          outcome: '你平稳制动，车速明显下降，车辆稳稳留在本车道。左后方快车从旁边驶过；继续观察，确认安全后再决定是否变道。',
          principle: '“让速不让道”：先在本车道制动，降低速度与碰撞能量，避免在慌乱中把风险转移到相邻车道。',
          caption: '推演结果：自车在本车道减速，左后方快车安全通过'
        },
        {
          key: 'C', text: '一边急刹一边猛打方向，尽量躲开前车', safe: false,
          head: '急刹加猛打方向，让车失去稳定',
          outcome: '重刹让重心前移，猛打方向又打破车身稳定，车辆摇摆着进入左车道，与后方来车出现碰撞风险。',
          principle: '制动和转向同时过猛，可能超出轮胎的附着极限。慌乱中“两个动作一起做”，往往比平稳制动更危险。',
          caption: '推演结果：急刹猛打方向，车辆失稳并进入冲突区域'
        }
      ]
    },
    {
      id: 3,
      svgTitle: '模拟演示：无保护左转路口，对向直行车正在接近',
      svgDesc: '俯视十字路口，自车从南向北准备左转，对向一辆直行车从北向南驶来。绿色虚线是自车的计划左转路径。',
      sceneTag: '场景 3 · 路口左转',
      kicker: '场景 03 · 你的决定',
      title: '路口左转，对向直行车驶来',
      brief: '你准备在没有左转箭头灯的路口左转，对向一辆直行车正在接近。此时你会怎么做？',
      facts: ['无保护左转', '对向直行车接近', '转弯让直行'],
      correct: 'C',
      caption: '场景 3 · 自车准备左转，对向直行车接近路口',
      base: s3Base,
      frame: s3Frame,
      options: [
        {
          key: 'A', text: '抢先转过去，赶在对向车到达前完成左转', safe: false,
          head: '抢行几秒，把自己送进冲突点',
          outcome: '你抢先驶入对向车道，对向直行车也正好到达。两车在路口中心相遇，发生碰撞风险。',
          principle: '转弯让直行。自车转弯的轨迹会占用对向直行车的路径，必须留出足够的时间与空间距离。',
          caption: '推演结果：抢先左转，与对向直行车发生冲突风险'
        },
        {
          key: 'B', text: '先开进路口中央，停在那里等对向车过去', safe: false,
          head: '停在冲突区，把路口变成“堵点”',
          outcome: '你驶入路口后停在中央，自车车身仍占用对向直行车的路径。对向车不断逼近，双方都陷入危险。',
          principle: '没有把握完成转弯时，应在停止线外等待，不要进入路口后再停下。把冲突区让出来，才是真正的安全。',
          caption: '推演结果：在路口中央停车，占用对向直行路径'
        },
        {
          key: 'C', text: '提前减速，在停止线前停车等待，确认对向直行车通过后再左转', safe: true,
          head: '先让直行，把路口留给安全',
          outcome: '你在停止线前平稳停住，对向直行车顺利通过。视野与通行空间都已明确，再观察、确认安全后完成左转。',
          principle: '“转弯让直行”不是客套，而是可预期的通行规则。在无保护路口，停车等待能避免把双方同时拖入冲突。',
          caption: '推演结果：停止线前停车让行，对向直行车安全通过'
        }
      ]
    }
  ];

  const decisionState = { index: 0, phase: 'choosing', selected: null, results: [null, null, null], raf: 0 };
  const decisionSvg = $('#decisionSvg');
  const decisionBase = $('#decisionBase');
  const decisionActors = $('#decisionActors');
  const decisionEffects = $('#decisionEffects');
  const decisionTitle = $('#decisionTitle');
  const decisionBrief = $('#decisionBrief');
  const decisionKicker = $('#decisionKicker');
  const decisionFacts = $('#decisionFacts');
  const decisionSceneTag = $('#decisionSceneTag');
  const decisionSceneCaption = $('#decisionSceneCaption');
  const decisionOptions = $('#decisionOptions');
  const decisionRun = $('#decisionRun');
  const decisionRunText = $('#decisionRunText');
  const decisionHint = $('#decisionHint');
  const decisionResult = $('#decisionResult');
  const decisionSteps = $('#decisionSteps');
  const decisionStepLabel = $('#decisionStepLabel');

  function scenarioNow() {
    return DECISION_SCENARIOS[decisionState.index];
  }

  function applyDecisionFrame(scenario, choice, t) {
    const frame = scenario.frame(choice, t);
    if (decisionActors) decisionActors.innerHTML = frame.actors;
    if (decisionEffects) decisionEffects.innerHTML = frame.effects;
  }

  function renderDecisionSteps() {
    if (decisionSteps) {
      decisionSteps.innerHTML = DECISION_SCENARIOS.map((scenario, i) => {
        const result = decisionState.results[i];
        let cls = '';
        let mark = String(i + 1);
        if (result) {
          cls = result.correct ? 'is-done' : 'is-wrong';
          mark = icon(result.correct ? 'check' : 'x');
        } else if (i === decisionState.index) {
          cls = 'is-current';
        }
        return `<li class="${cls}"><span class="step-mark">${mark}</span><span>场景 ${i + 1}</span></li>`;
      }).join('');
    }
    if (decisionStepLabel) {
      const allDone = decisionState.results.every(Boolean);
      const correctCount = decisionState.results.filter(r => r && r.correct).length;
      decisionStepLabel.textContent = allDone ? `挑战完成 · 答对 ${correctCount} / 3` : `场景 ${decisionState.index + 1} / 3`;
    }
  }

  function updateDecisionControls() {
    const phase = decisionState.phase;
    if (decisionOptions) {
      decisionOptions.classList.toggle('is-locked', phase !== 'choosing');
      $$('input[type="radio"]', decisionOptions).forEach(input => { input.disabled = phase !== 'choosing'; });
    }
    if (decisionRun) decisionRun.disabled = phase !== 'choosing' || !decisionState.selected;
    if (decisionRunText) {
      decisionRunText.textContent = phase === 'animating' ? '推演中…' : phase === 'result' ? '推演完成' : '执行决策';
    }
    if (decisionHint && phase === 'choosing') {
      decisionHint.textContent = decisionState.selected ? `已选择 ${decisionState.selected}。点击“执行决策”，看看接下来会发生什么。` : '先选择一个动作，再执行。';
    }
  }

  function loadDecisionScenario(index, focusOption = false) {
    window.cancelAnimationFrame(decisionState.raf);
    decisionState.raf = 0;
    decisionState.index = index;
    decisionState.phase = 'choosing';
    decisionState.selected = null;
    const scenario = scenarioNow();

    if (decisionTitle) decisionTitle.textContent = scenario.title;
    if (decisionBrief) decisionBrief.textContent = scenario.brief;
    if (decisionKicker) decisionKicker.textContent = scenario.kicker;
    if (decisionFacts) decisionFacts.innerHTML = scenario.facts.map(fact => `<span class="fact-chip">${esc(fact)}</span>`).join('');
    if (decisionSceneTag) decisionSceneTag.textContent = scenario.sceneTag;
    if (decisionSceneCaption) decisionSceneCaption.textContent = scenario.caption;
    if (decisionSvg) {
      decisionSvg.dataset.scenario = String(scenario.id);
      const titleEl = $('#decisionSvgTitle');
      const descEl = $('#decisionSvgDesc');
      if (titleEl) titleEl.textContent = scenario.svgTitle;
      if (descEl) descEl.textContent = scenario.svgDesc;
    }
    if (decisionBase) decisionBase.innerHTML = scenario.base();
    applyDecisionFrame(scenario, null, 0);
    if (decisionOptions) {
      decisionOptions.innerHTML = scenario.options.map(option => `
        <label class="decision-option" for="decision-${scenario.id}-${option.key}">
          <input type="radio" name="decision-${scenario.id}" id="decision-${scenario.id}-${option.key}" value="${option.key}">
          <span class="option-letter">${option.key}</span>
          <span class="option-text">${esc(option.text)}</span>
          <span class="option-indicator" aria-hidden="true">${icon('x')}${icon('check')}</span>
        </label>`).join('');
    }
    if (decisionResult) {
      decisionResult.hidden = true;
      decisionResult.innerHTML = '';
      decisionResult.classList.remove('is-danger');
    }
    renderDecisionSteps();
    updateDecisionControls();
    if (focusOption) {
      window.setTimeout(() => {
        const first = decisionOptions ? $('input[type="radio"]', decisionOptions) : null;
        if (first) first.focus({ preventScroll: true });
      }, 40);
    }
  }

  function completeDecision(scenario, choice) {
    decisionState.phase = 'result';
    decisionState.raf = 0;
    applyDecisionFrame(scenario, choice, 1);
    const safe = choice.safe;
    decisionState.results[decisionState.index] = { selected: choice.key, correct: safe };
    renderDecisionSteps();
    updateDecisionControls();
    if (decisionHint) {
      decisionHint.textContent = safe
        ? '推演完成：这次选择把安全留给了所有人。读一读解析，再继续。'
        : '推演完成：发生了风险。别急，读一读解析，看看怎样做会更稳妥。';
    }
    if (!decisionResult) return;
    const correct = scenario.options.find(option => option.key === scenario.correct);
    const isLast = decisionState.index === DECISION_SCENARIOS.length - 1;
    let html = `
      <div class="result-head">
        <span class="result-icon">${icon(safe ? 'check' : 'x')}</span>
        <div>
          <span class="result-kicker">${safe ? '推演结果 · 安全通过' : '推演结果 · 风险发生'}</span>
          <h4>${esc(choice.head)}</h4>
        </div>
      </div>
      <p class="result-text">${esc(choice.outcome)}</p>
      ${safe ? '' : `<p class="result-correct">更稳妥的选择：${correct.key} · ${esc(correct.text)}</p>`}
      <div class="result-principle">${icon('info')}<span>${esc(choice.principle)}</span></div>`;
    if (isLast) {
      const count = decisionState.results.filter(result => result && result.correct).length;
      const copy = count === 3
        ? '决策很稳：你总是先降低最坏后果，再考虑通行效率。'
        : count === 2
          ? '不错！再想一想：面对不确定的目标，是否为安全留足了余量？'
          : '别灰心。记住安全决策的顺序：先避免最坏结果，再争取通行效率。';
      html += `
        <div class="result-summary">
          <div class="summary-score"><span>答对</span><strong>${count}</strong><small>/ 3</small></div>
          <p class="summary-copy">${esc(copy)}</p>
          <button class="btn btn-primary" type="button" data-action="restart">${icon('reset')}重新挑战</button>
        </div>`;
    } else {
      const nextLabel = decisionState.index === DECISION_SCENARIOS.length - 2 ? '查看最终成绩' : '进入下一场景';
      html += `<button class="btn btn-dark result-next" type="button" data-action="next">${nextLabel}${icon('arrow-right')}</button>`;
    }
    decisionResult.innerHTML = html;
    decisionResult.classList.toggle('is-danger', !safe);
    decisionResult.hidden = false;
    window.setTimeout(() => decisionResult.focus({ preventScroll: true }), 30);
  }

  function startDecisionAnimation() {
    const scenario = scenarioNow();
    const choice = scenario.options.find(option => option.key === decisionState.selected);
    if (decisionState.phase !== 'choosing' || !choice) return;
    decisionState.phase = 'animating';
    updateDecisionControls();
    if (decisionSceneCaption) decisionSceneCaption.textContent = choice.caption;
    if (decisionResult) decisionResult.hidden = true;
    if (reduceMotion) {
      applyDecisionFrame(scenario, choice, 1);
      completeDecision(scenario, choice);
      return;
    }
    const started = performance.now();
    const duration = 3000;
    const tick = now => {
      if (decisionState.phase !== 'animating') return;
      const t = clamp((now - started) / duration, 0, 1);
      applyDecisionFrame(scenario, choice, t);
      if (t >= 1) {
        completeDecision(scenario, choice);
      } else {
        decisionState.raf = window.requestAnimationFrame(tick);
      }
    };
    decisionState.raf = window.requestAnimationFrame(tick);
  }

  if (decisionOptions) {
    decisionOptions.addEventListener('change', event => {
      const input = event.target.closest('input[type="radio"]');
      if (!input || decisionState.phase !== 'choosing') return;
      decisionState.selected = input.value;
      updateDecisionControls();
    });
  }
  if (decisionRun) decisionRun.addEventListener('click', startDecisionAnimation);
  if (decisionResult) {
    decisionResult.addEventListener('click', event => {
      const actionButton = event.target.closest('[data-action]');
      if (!actionButton) return;
      if (actionButton.dataset.action === 'next') {
        loadDecisionScenario(Math.min(decisionState.index + 1, DECISION_SCENARIOS.length - 1), true);
      } else if (actionButton.dataset.action === 'restart') {
        decisionState.results = [null, null, null];
        loadDecisionScenario(0, true);
      }
    });
  }
  loadDecisionScenario(0);

  /* ---------- 05 控制：弯道循迹调参台 ---------- */
  const CTRL = Object.freeze({
    X0: 62, X1: 558, CY: 212, AMP: 55, HALF: 56,
    VX: 112, DT: 1 / 240, TAU: 0.14, CM: 3
  });
  const controlCanvas = $('#controlCanvas');
  const controlKp = $('#controlKp');
  const controlKd = $('#controlKd');
  const controlKpOut = $('#controlKpOut');
  const controlKdOut = $('#controlKdOut');
  const controlError = $('#controlError');
  const controlMaxError = $('#controlMaxError');
  const controlProgress = $('#controlProgress');
  const controlRun = $('#controlRun');
  const controlRunText = $('#controlRunText');
  const controlFeedback = $('#controlFeedback');
  const controlReset = $('#controlReset');
  const presetButtons = $$('.preset-btn');
  const DEFAULT_CTRL = { kp: 24, kd: 6 };

  function ctrlRef(x) {
    const u = (x - CTRL.X0) / (CTRL.X1 - CTRL.X0);
    return CTRL.CY - CTRL.AMP * Math.sin(u * Math.PI * 2);
  }
  function ctrlSlope(x) {
    const u = (x - CTRL.X0) / (CTRL.X1 - CTRL.X0);
    return -CTRL.AMP * Math.cos(u * Math.PI * 2) * (2 * Math.PI / (CTRL.X1 - CTRL.X0));
  }
  function createControlSim() {
    return {
      x: CTRL.X0, y: ctrlRef(CTRL.X0), vy: 0, a: 0, t: 0, step: 0,
      err: 0, maxErr: 0, cmd: 0, done: false, offRoad: false,
      hist: [{ x: CTRL.X0, err: 0 }]
    };
  }
  const control = {
    kp: DEFAULT_CTRL.kp, kd: DEFAULT_CTRL.kd,
    sim: createControlSim(), running: false, raf: 0, lastTime: 0, acc: 0
  };

  function stepControlSim(sim) {
    const slope = ctrlSlope(sim.x);
    const err = sim.y - ctrlRef(sim.x);
    const dErr = sim.vy - slope * CTRL.VX;
    const command = -control.kp * err - control.kd * dErr;
    sim.a += (command - sim.a) * (CTRL.DT / CTRL.TAU);
    sim.vy += sim.a * CTRL.DT;
    sim.y += sim.vy * CTRL.DT;
    sim.x += CTRL.VX * CTRL.DT;
    sim.t += CTRL.DT;
    sim.step += 1;
    sim.cmd = command;
    let errAfter = sim.y - ctrlRef(sim.x);
    sim.err = errAfter;
    if (Math.abs(errAfter) > sim.maxErr) sim.maxErr = Math.abs(errAfter);
    if (sim.step % 6 === 0) sim.hist.push({ x: sim.x, err: errAfter });
    if (Math.abs(errAfter) > CTRL.HALF) {
      sim.offRoad = true;
      sim.done = true;
      sim.x = clamp(sim.x, CTRL.X0, CTRL.X1);
      sim.hist.push({ x: sim.x, err: errAfter });
    } else if (sim.x >= CTRL.X1) {
      sim.x = CTRL.X1;
      sim.done = true;
      errAfter = sim.y - ctrlRef(sim.x);
      sim.err = errAfter;
      sim.maxErr = Math.max(sim.maxErr, Math.abs(errAfter));
      sim.hist.push({ x: sim.x, err: errAfter });
    }
  }

  function updateControlHud() {
    const sim = control.sim;
    const errorCm = Math.round(Math.abs(sim.err) * CTRL.CM);
    const maxCm = Math.round(sim.maxErr * CTRL.CM);
    const progress = Math.round(clamp((sim.x - CTRL.X0) / (CTRL.X1 - CTRL.X0), 0, 1) * 100);
    if (controlError) controlError.textContent = `${errorCm} cm`;
    if (controlMaxError) controlMaxError.textContent = `${maxCm} cm`;
    if (controlProgress) controlProgress.textContent = `${progress}%`;
  }

  function updateControlButton() {
    if (!controlRun || !controlRunText) return;
    let label = '开始循迹';
    let iconName = 'play';
    if (control.running) {
      label = '暂停循迹';
      iconName = 'pause';
    } else if (control.sim.done) {
      label = '再试一次';
      iconName = 'reset';
    } else if (control.sim.t > 0) {
      label = '继续循迹';
      iconName = 'play';
    }
    controlRunText.textContent = label;
    const use = controlRun.querySelector('use');
    if (use) setIcon(use, iconName);
  }

  function setControlFeedback(type, text) {
    if (!controlFeedback) return;
    controlFeedback.classList.remove('is-idle', 'is-success', 'is-warn', 'is-danger');
    controlFeedback.classList.add(`is-${type}`);
    const use = controlFeedback.querySelector('use');
    if (use) setIcon(use, type === 'success' ? 'check' : type === 'danger' ? 'x' : 'info');
    const span = controlFeedback.querySelector('span');
    if (span) span.textContent = text;
  }

  function updateControlSliders() {
    if (controlKp && controlKd) {
      if (controlKpOut) controlKpOut.textContent = String(control.kp);
      if (controlKdOut) controlKdOut.textContent = String(control.kd);
      controlKp.value = String(control.kp);
      controlKd.value = String(control.kd);
      const kpMin = Number(controlKp.min), kpMax = Number(controlKp.max);
      const kdMin = Number(controlKd.min), kdMax = Number(controlKd.max);
      controlKp.style.setProperty('--fill', `${((control.kp - kpMin) / (kpMax - kpMin)) * 100}%`);
      controlKd.style.setProperty('--fill', `${((control.kd - kdMin) / (kdMax - kdMin)) * 100}%`);
      controlKp.setAttribute('aria-valuetext', `转向力度 ${control.kp}`);
      controlKd.setAttribute('aria-valuetext', `提前修正 ${control.kd}`);
    }
    presetButtons.forEach(button => {
      const active = Number(button.dataset.kp) === control.kp && Number(button.dataset.kd) === control.kd;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function pauseControlLoop() {
    if (control.raf) window.cancelAnimationFrame(control.raf);
    control.raf = 0;
  }

  function resetControlSim() {
    control.running = false;
    pauseControlLoop();
    control.sim = createControlSim();
    control.acc = 0;
    control.lastTime = 0;
    updateControlHud();
    updateControlButton();
    drawControl();
  }

  function applyControlParams(kp, kd, source = 'user') {
    control.kp = clamp(Math.round(kp), 8, 32);
    control.kd = clamp(Math.round(kd), 0, 10);
    resetControlSim();
    updateControlSliders();
    if (source === 'reset') {
      setControlFeedback('idle', '已恢复均衡设置：Kp 24 · Kd 6。点击“开始循迹”，看看它怎样平稳过弯。');
    } else if (source === 'preset') {
      const preset = presetButtons.find(button => Number(button.dataset.kp) === control.kp && Number(button.dataset.kd) === control.kd);
      setControlFeedback('idle', `已载入预设“${preset ? $('strong', preset).textContent : '自定义'}”。点击“开始循迹”，观察它和之前有什么不同。`);
    } else if (source === 'user') {
      setControlFeedback('idle', '参数已更新，车辆回到起点。点击“开始循迹”，对比一下这次的轨迹。');
    }
  }

  function finishControlRun() {
    control.running = false;
    control.raf = 0;
    updateControlHud();
    updateControlButton();
    drawControl();
    const sim = control.sim;
    const maxCm = Math.round(sim.maxErr * CTRL.CM);
    if (sim.offRoad) {
      if (control.kd <= 2) {
        setControlFeedback('danger', `车辆冲出了车道边界（最大偏差超过 168 cm）。转向修正太猛，又缺少 Kd 的提前抑制，车辆越修越偏。试试增大 Kd，或把 Kp 调小一些。`);
      } else {
        setControlFeedback('danger', `车辆冲出了车道边界（最大偏差超过 168 cm）。当前 Kp 偏大或 Kd 仍不足以抑制摆动。试着降低转向力度，并让 Kd 与它配合。`);
      }
    } else if (maxCm <= 54) {
      setControlFeedback('success', `循迹成功！最大横向偏差 ${maxCm} cm，全程保持 54 cm 安全带内。Kp 负责及时修正，Kd 负责提前抑制摆动，两者配合让车身稳稳贴住弯道。`);
    } else if (control.kp <= 16) {
      setControlFeedback('warn', `跑完了全程，但最大偏差 ${maxCm} cm，超出了 54 cm 安全带。转向修正偏慢：车辆已经偏离后才慢慢跟上来。试着增大 Kp，并观察 Kd 的效果。`);
    } else if (control.kd <= 3) {
      setControlFeedback('warn', `跑完了全程，但最大偏差 ${maxCm} cm，超出了 54 cm 安全带。车身来回摆动：修正没有及时被“踩住”。试着增大 Kd 来抑制超调，或稍微降低 Kp。`);
    } else {
      setControlFeedback('warn', `跑完了全程，但最大偏差 ${maxCm} cm，超出了 54 cm 安全带。试着微调 Kp 与 Kd：一个决定修正力度，一个帮助提前抑制摆动。`);
    }
  }

  function controlTick(now) {
    if (!control.running) return;
    const dt = Math.min(0.05, Math.max(0, (now - control.lastTime) / 1000));
    control.lastTime = now;
    control.acc += dt;
    let guard = 0;
    while (control.acc >= CTRL.DT && !control.sim.done && guard < 30) {
      stepControlSim(control.sim);
      control.acc -= CTRL.DT;
      guard += 1;
    }
    updateControlHud();
    drawControl();
    if (control.sim.done) {
      finishControlRun();
    } else {
      control.raf = window.requestAnimationFrame(controlTick);
    }
  }

  function startControlRun() {
    if (control.running || control.sim.done) return;
    control.running = true;
    control.lastTime = performance.now();
    control.acc = 0;
    updateControlButton();
    setControlFeedback('idle', '正在循迹：观察车身有没有贴住绿色目标带，以及下方偏差曲线怎样起伏。');
    pauseControlLoop();
    control.raf = window.requestAnimationFrame(controlTick);
  }

  function onControlRunClick() {
    if (control.running) {
      control.running = false;
      pauseControlLoop();
      updateControlButton();
      setControlFeedback('idle', '已暂停。点击“继续循迹”，从当前位置接着观察。');
    } else if (control.sim.done) {
      resetControlSim();
      startControlRun();
    } else {
      startControlRun();
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function traceRoadBand(ctx, half, start = 38, end = 586, reverse = false) {
    const first = reverse ? end : start;
    const step = reverse ? -6 : 6;
    for (let x = first; reverse ? x >= start : x <= end; x += step) {
      const y = ctrlRef(x) + (reverse ? half : -half);
      if (x === first && !reverse) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawControlScene(ctx) {
    const sim = control.sim;
    const bg = ctx.createLinearGradient(0, 0, 0, 470);
    bg.addColorStop(0, '#10251e');
    bg.addColorStop(0.55, '#0d1f19');
    bg.addColorStop(1, '#0a1713');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 620, 470);
    const glow = ctx.createRadialGradient(260, 70, 0, 260, 70, 300);
    glow.addColorStop(0, 'rgba(70,140,105,.17)');
    glow.addColorStop(1, 'rgba(70,140,105,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 620, 360);
    ctx.fillStyle = 'rgba(238,246,221,.075)';
    for (let gx = 12; gx < 620; gx += 22) {
      for (let gy = 12; gy < 470; gy += 22) {
        ctx.beginPath();
        ctx.arc(gx, gy, 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 顶部图例
    ctx.save();
    ctx.font = '600 11px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#cdf65a';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(26, 24); ctx.lineTo(52, 24); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(243,240,231,.66)';
    ctx.fillText('目标路径', 58, 24.5);
    ctx.strokeStyle = '#ffc266';
    ctx.beginPath(); ctx.moveTo(132, 24); ctx.lineTo(158, 24); ctx.stroke();
    ctx.fillStyle = 'rgba(243,240,231,.66)';
    ctx.fillText('实际轨迹', 164, 24.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(243,240,231,.4)';
    ctx.fillText('固定车速 · 简化动力学', 592, 24.5);
    ctx.restore();

    // 路面（路肩 → 车道）
    ctx.save();
    ctx.beginPath(); traceRoadBand(ctx, CTRL.HALF + 6); ctx.fillStyle = '#12271f'; ctx.fill();
    ctx.beginPath(); traceRoadBand(ctx, CTRL.HALF); ctx.fillStyle = '#1a352c'; ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(244,242,232,.26)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let x = 38; x <= 586; x += 6) {
        const y = ctrlRef(x) + side * (CTRL.HALF - 1.5);
        if (x === 38) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // 安全目标带（±54 cm）
    const safeHalf = 54 / CTRL.CM; // 18 px
    ctx.beginPath();
    for (let x = 38; x <= 586; x += 5) { const y = ctrlRef(x) - safeHalf; if (x === 38) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    for (let x = 586; x >= 38; x -= 5) ctx.lineTo(x, ctrlRef(x) + safeHalf);
    ctx.closePath();
    ctx.fillStyle = 'rgba(205,246,90,.105)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(205,246,90,.21)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#cdf65a';
    ctx.globalAlpha = 0.64;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    for (let x = 38; x <= 586; x += 5) { const y = ctrlRef(x); if (x === 38) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.restore();

    // 起终点方格线
    function checkered(x) {
      const half = CTRL.HALF - 1.5;
      const rows = 11;
      const rowH = (half * 2) / rows;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          const y = ctrlRef(x) - half + r * rowH;
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(243,240,231,.48)' : 'rgba(16,35,28,.65)';
          ctx.fillRect(x - 7 + c * 7, y, 7, rowH + 0.4);
        }
      }
    }
    checkered(CTRL.X0);
    checkered(CTRL.X1);
    ctx.save();
    ctx.font = '600 10px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(243,240,231,.42)';
    ctx.textAlign = 'center';
    ctx.fillText('起点', CTRL.X0, ctrlRef(CTRL.X0) + CTRL.HALF + 18);
    ctx.fillText('终点', CTRL.X1, ctrlRef(CTRL.X1) + CTRL.HALF + 18);
    ctx.restore();

    // 实际行驶轨迹
    if (sim.hist.length > 1) {
      ctx.save();
      ctx.beginPath();
      sim.hist.forEach((point, index) => {
        const px = point.x;
        const py = ctrlRef(point.x) + point.err;
        if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#ffc266';
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,194,102,.45)';
      ctx.shadowBlur = 9;
      ctx.stroke();
      ctx.restore();
    }

    // 自车
    ctx.save();
    const angle = Math.atan2(ctrlSlope(sim.x) + sim.vy / CTRL.VX, 1);
    ctx.translate(sim.x, sim.y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath(); ctx.ellipse(0, 5, 25, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b1914';
    for (const wx of [-14, 6]) {
      roundRectPath(ctx, wx, -13, 10, 4.5, 2); ctx.fill();
      roundRectPath(ctx, wx, 8.5, 10, 4.5, 2); ctx.fill();
    }
    const carFill = ctx.createLinearGradient(-22, 0, 22, 0);
    carFill.addColorStop(0, '#b2df45');
    carFill.addColorStop(0.55, '#d6ff75');
    carFill.addColorStop(1, '#edffb4');
    roundRectPath(ctx, -23, -11, 46, 22, 8);
    ctx.fillStyle = carFill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,25,19,.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    roundRectPath(ctx, -11, -8, 13, 16, 4);
    ctx.fillStyle = '#17332a'; ctx.fill();
    roundRectPath(ctx, 7, -7.5, 8, 15, 3.5);
    ctx.fillStyle = '#12271f'; ctx.fill();
    ctx.fillStyle = '#fff4c4';
    ctx.beginPath(); ctx.arc(20.5, -6.7, 1.6, 0, Math.PI * 2); ctx.arc(20.5, 6.7, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6d4f';
    ctx.fillRect(-22.5, -8.5, 3, 3.5);
    ctx.fillRect(-22.5, 5, 3, 3.5);
    ctx.restore();

    // 底部：横向偏差曲线
    const plot = { x: 52, y: 348, w: 542, h: 102 };
    const centerY = plot.y + plot.h / 2;
    const chartScale = (plot.h / 2) / 60; // 图表的 ±60 px = ±180 cm
    ctx.save();
    ctx.font = '600 10.5px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(243,240,231,.5)';
    ctx.textBaseline = 'middle';
    ctx.fillText('横向偏差曲线', plot.x, 335);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(205,246,90,.68)';
    ctx.fillText('绿色安全带：±54 cm', plot.x + plot.w, 335);
    roundRectPath(ctx, plot.x, plot.y, plot.w, plot.h, 10);
    ctx.fillStyle = 'rgba(243,240,231,.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(243,240,231,.11)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.save();
    roundRectPath(ctx, plot.x, plot.y, plot.w, plot.h, 10);
    ctx.clip();
    ctx.fillStyle = 'rgba(205,246,90,.115)';
    ctx.fillRect(plot.x, centerY - 18 * chartScale, plot.w, 36 * chartScale);
    ctx.strokeStyle = 'rgba(243,240,231,.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(plot.x, centerY); ctx.lineTo(plot.x + plot.w, centerY); ctx.stroke();
    ctx.setLineDash([]);
    if (sim.hist.length > 1) {
      ctx.beginPath();
      sim.hist.forEach((point, index) => {
        const px = plot.x + ((clamp(point.x, CTRL.X0, CTRL.X1) - CTRL.X0) / (CTRL.X1 - CTRL.X0)) * plot.w;
        const py = centerY - clamp(point.err, -60, 60) * chartScale;
        if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#ffc266';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      const last = sim.hist[sim.hist.length - 1];
      const lx = plot.x + ((clamp(last.x, CTRL.X0, CTRL.X1) - CTRL.X0) / (CTRL.X1 - CTRL.X0)) * plot.w;
      const ly = centerY - clamp(last.err, -60, 60) * chartScale;
      ctx.fillStyle = '#ffc266';
      ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#ffc266';
      ctx.beginPath(); ctx.arc(plot.x, centerY, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.font = '600 9.5px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(243,240,231,.38)';
    ctx.fillText('+180', plot.x - 7, plot.y + 8);
    ctx.fillText('0', plot.x - 7, centerY);
    ctx.fillText('−180', plot.x - 7, plot.y + plot.h - 7);
    ctx.restore();
  }

  function drawControl() {
    if (!controlCanvas) return;
    const ctx = controlCanvas.getContext('2d');
    if (!ctx || controlCanvas.width < 2) return;
    ctx.setTransform(controlCanvas.width / 620, 0, 0, controlCanvas.height / 470, 0, 0);
    ctx.clearRect(0, 0, 620, 470);
    drawControlScene(ctx);
  }

  function resizeControlCanvas() {
    if (!controlCanvas) return;
    const rect = controlCanvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * dpr);
    const height = Math.round(rect.height * dpr);
    if (controlCanvas.width !== width || controlCanvas.height !== height) {
      controlCanvas.width = width;
      controlCanvas.height = height;
    }
    drawControl();
  }

  if (controlKp) {
    controlKp.addEventListener('input', () => applyControlParams(Number(controlKp.value), control.kd, 'user'));
  }
  if (controlKd) {
    controlKd.addEventListener('input', () => applyControlParams(control.kp, Number(controlKd.value), 'user'));
  }
  presetButtons.forEach(button => {
    button.addEventListener('click', () => applyControlParams(Number(button.dataset.kp), Number(button.dataset.kd), 'preset'));
  });
  if (controlRun) controlRun.addEventListener('click', onControlRunClick);
  if (controlReset) controlReset.addEventListener('click', () => applyControlParams(DEFAULT_CTRL.kp, DEFAULT_CTRL.kd, 'reset'));
  if (controlCanvas) {
    if ('ResizeObserver' in window) {
      const canvasObserver = new ResizeObserver(resizeControlCanvas);
      canvasObserver.observe(controlCanvas.parentElement || controlCanvas);
    } else {
      window.addEventListener('resize', resizeControlCanvas);
    }
  }
  updateControlSliders();
  updateControlHud();
  updateControlButton();
  resizeControlCanvas();
  window.addEventListener('load', resizeControlCanvas, { once: true });

  /* ============================================================
     07 · 知识自测
     ============================================================ */
  const quizMain = $('#quizMain');
  if (quizMain) {
    const LETTERS = ['A', 'B', 'C', 'D'];
    const QUESTIONS = [
      {
        short: '摄像头漏检了行人，怎么办？',
        question: '夜间行车时，摄像头没有识别出一名穿深色衣服的行人，但激光雷达和毫米波雷达都探测到了前方有运动目标。以下哪种改进思路最合理？',
        options: [
          '把摄像头画面整体调亮，直到能看清为止',
          '关闭摄像头，以后只相信毫米波雷达',
          '采用多传感器融合，用激光雷达和毫米波雷达的测距、运动线索弥补摄像头的不足',
          '只增加车内屏幕亮度，让驾驶员看得更清楚'
        ],
        answer: 2,
        explanation: '摄像头依赖光照，夜间对低对比度目标容易漏检；激光雷达能补充精确的距离和轮廓信息，毫米波雷达擅长测距和测速。多传感器融合让它们优势互补、互相校验。但要注意：融合能提高容错，并不等于绝对可靠，也不能保证摄像头“看清”颜色、标志等细节。'
      },
      {
        short: '怎样理解多传感器融合？',
        question: '关于多传感器融合，下面哪种说法更准确？',
        options: [
          '它能利用不同传感器的互补信息、互相校验，但仍可能漏检或误检',
          '把所有传感器的识别结果简单平均，结果就一定更准确',
          '传感器装得越多，感知系统就百分之百不会出错',
          '只要装了激光雷达，就不需要摄像头或毫米波雷达了'
        ],
        answer: 0,
        explanation: '不同传感器各有“盲区”：摄像头怕暗、怕逆光，毫米波雷达分辨率相对较低，激光雷达在雨雾中也可能衰减。融合的价值是互补与校验，不是简单投票，更不是数量叠加就万无一失。如果所有传感器同时被遮挡，系统依然可能漏检。'
      },
      {
        short: '前车急刹、左后有快车，怎么选？',
        question: '你以 50 km/h 行驶，前车突然急刹，同时左后方有一辆快车正在接近。以下应对中，最稳妥的是？',
        options: [
          '立刻向左猛打方向变道',
          '鸣笛提醒前车，并紧贴前车行驶',
          '加速向右挤入非机动车道',
          '先平稳制动减速、稳住本车道，同时观察左后方，确认安全后再决定'
        ],
        answer: 3,
        explanation: '安全决策不只看“哪边有空”，还要看速度和风险。先制动能尽快降低车速与碰撞能量，稳住本车道也避免与左后方快车发生二次碰撞；等横向空间确认安全后再考虑避让，比猛打方向更稳妥。紧急避让没有“永远正确”的固定答案，现实中要结合车速、距离和周围交通综合判断。'
      },
      {
        short: '不断测偏差、调方向，是什么控制？',
        question: '在“弯道循迹调参台”里，车辆不断测量当前位置与规划路线的偏差，再调整转向，然后继续测量。这个过程主要体现了什么？',
        options: [
          '开环控制：发出指令后不再检查结果',
          '只用预测、不需要感知的控制',
          '闭环反馈控制：测量偏差、修正、再测量',
          '纯随机试错，与前一次偏差无关'
        ],
        answer: 2,
        explanation: '传感器（这里简化为横向偏差）把“实际走到了哪里”告诉控制器，控制器据此计算转向修正量，执行后再次测量。把输出结果送回输入端、持续纠偏的结构就是闭环反馈控制。Kp 管当前偏差的纠正力度，Kd 管对偏差变化趋势的“预判”。'
      },
      {
        short: '辅助驾驶等于自动驾驶吗？',
        question: '关于日常见到的“辅助驾驶”和“自动驾驶”，下列说法正确的是？',
        options: [
          'L2 级组合驾驶辅助可以完全替代驾驶员，开车时可以睡觉',
          'L2 级系统需要驾驶员持续关注并随时准备接管；更高阶系统目前也只在部分场景或区域测试、运营',
          '只要车辆能自动跟车和保持车道，就已经是 L5 级完全自动驾驶',
          '自动驾驶的长尾场景、伦理与责任问题已经完全解决'
        ],
        answer: 1,
        explanation: '按照我国《汽车驾驶自动化分级》，L2 级组合驾驶辅助仍要求驾驶员持续关注路况并随时接管；L3 及以上才在限定条件下由系统承担部分或全部动态驾驶任务，而且往往限定运行范围。目前量产乘用车普遍处于 L2 及以下，更高阶的无人化运营多在特定城市、园区或道路上先试先行。'
      }
    ];

    const quizState = {
      index: 0,
      selected: null,
      confirmed: false,
      answers: Array(QUESTIONS.length).fill(null),
      finished: false
    };
    const quizRefs = {
      sideNum: $('#quizSideNum'),
      bar: $('#quizProgressBar'),
      answered: $('#quizAnswered'),
      correct: $('#quizCorrect')
    };
    const pad2 = value => String(value).padStart(2, '0');

    function renderQuizSide() {
      const answered = quizState.answers.filter(value => value !== null).length;
      const correct = quizState.answers.reduce((sum, value, index) => sum + (value === QUESTIONS[index].answer ? 1 : 0), 0);
      if (quizRefs.sideNum) quizRefs.sideNum.textContent = pad2(quizState.finished ? QUESTIONS.length : quizState.index + 1);
      if (quizRefs.bar) quizRefs.bar.style.width = `${((quizState.finished ? QUESTIONS.length : answered) / QUESTIONS.length) * 100}%`;
      if (quizRefs.answered) quizRefs.answered.textContent = String(answered);
      if (quizRefs.correct) quizRefs.correct.textContent = String(correct);
    }

    function renderQuizQuestion() {
      const index = quizState.index;
      const q = QUESTIONS[index];
      const selected = quizState.selected;
      const confirmed = quizState.confirmed;
      const dots = QUESTIONS.map((item, dotIndex) => {
        let cls = 'quiz-dot';
        const saved = quizState.answers[dotIndex];
        if (saved !== null) cls += saved === item.answer ? ' is-correct' : ' is-wrong';
        else if (dotIndex === index) cls += ' is-current';
        return `<span class="${cls}"></span>`;
      }).join('');

      const optionsHtml = q.options.map((option, optionIndex) => {
        let cls = 'quiz-option';
        let indicator = '';
        if (confirmed) {
          if (optionIndex === q.answer) {
            cls += ' is-correct';
            indicator = icon('check');
          } else if (optionIndex === selected) {
            cls += ' is-wrong';
            indicator = icon('x');
          } else {
            cls += ' is-dim';
          }
        } else if (optionIndex === selected) {
          cls += ' is-selected';
        }
        return `<button class="${cls}" type="button" data-option="${optionIndex}" ${confirmed ? 'disabled' : ''} aria-pressed="${!confirmed && optionIndex === selected}">
          <span class="option-letter">${LETTERS[optionIndex]}</span>
          <span class="option-text">${esc(option)}</span>
          <span class="quiz-option-indicator" aria-hidden="true">${indicator}</span>
        </button>`;
      }).join('');

      let explanationHtml = '';
      let tip = '选择一个你认为最合理的答案。';
      let buttonLabel = '确认答案';
      if (confirmed) {
        const isCorrect = selected === q.answer;
        explanationHtml = `<div class="quiz-explanation${isCorrect ? '' : ' is-wrong-exp'}" role="status">
          <div class="exp-head">${icon(isCorrect ? 'check' : 'x')}${isCorrect ? '判断正确！' : '这次没选对，再看看解析'}</div>
          <p>${esc(q.explanation)}</p>
        </div>`;
        tip = index === QUESTIONS.length - 1 ? '五道题已全部完成，点击查看你的成绩与逐题回顾。' : `已确认答案。正确答案是 ${LETTERS[q.answer]}，读懂解析后再进入下一题。`;
        buttonLabel = index === QUESTIONS.length - 1 ? '查看成绩' : '下一题';
      } else if (selected !== null) {
        tip = `已选择 ${LETTERS[selected]}。确认后将锁定答案并立即显示解析。`;
      }

      quizMain.innerHTML = `
        <div class="quiz-meta">
          <span class="quiz-meta-label">QUESTION ${pad2(index + 1)} / ${pad2(QUESTIONS.length)}</span>
          <div class="quiz-dots" aria-hidden="true">${dots}</div>
        </div>
        <h3 class="quiz-question" id="quizQuestion" tabindex="-1">${esc(q.question)}</h3>
        <div class="quiz-options" role="group" aria-labelledby="quizQuestion">${optionsHtml}</div>
        ${explanationHtml}
        <div class="quiz-footer">
          <div class="quiz-tip" role="status">${esc(tip)}</div>
          <button class="btn btn-dark" id="quizConfirm" type="button" ${!confirmed && selected === null ? 'disabled' : ''}>${buttonLabel}${icon('arrow-right')}</button>
        </div>`;
    }

    function renderQuizResult() {
      const total = QUESTIONS.length;
      const correct = quizState.answers.reduce((sum, value, index) => sum + (value === QUESTIONS[index].answer ? 1 : 0), 0);
      const percent = Math.round((correct / total) * 100);
      let title = '';
      let subtitle = '';
      if (correct === total) {
        title = '满分通过，驾驶直觉很在线！';
        subtitle = '你不只记住了结论，也抓住了“感知—决策—控制”的反馈逻辑。试着把今天的知识讲给身边的人听吧。';
      } else if (correct >= 3) {
        title = '不错，基础已经稳住。';
        subtitle = '大部分关键概念都理解了。展开下面的错题回顾，把没弄清的那一处补上，你会更稳。';
      } else {
        title = '别灰心，再练一轮会更稳。';
        subtitle = '自动驾驶的知识点很多，第一次没答好很正常。先看看逐题解析，再回到上面的模拟里动手试一次。';
      }
      const review = QUESTIONS.map((q, index) => {
        const userAnswer = quizState.answers[index];
        const isCorrect = userAnswer === q.answer;
        return `<details class="review-item${isCorrect ? '' : ' is-wrong'}">
          <summary>
            <span class="review-status" aria-hidden="true">${icon(isCorrect ? 'check' : 'x')}</span>
            <span class="review-summary-text">
              <span class="review-no" aria-label="第 ${index + 1} 题">${pad2(index + 1)}</span>
              <span class="review-question">${esc(q.short)}</span>
              <span class="review-verdict">${isCorrect ? '答对' : '答错'}</span>
            </span>
            ${icon('chevron', 'review-chevron')}
          </summary>
          <div class="review-body">
            <p><strong>你的答案：</strong>${LETTERS[userAnswer]}. ${esc(q.options[userAnswer])}</p>
            ${isCorrect ? '' : `<p><strong>正确答案：</strong>${LETTERS[q.answer]}. ${esc(q.options[q.answer])}</p>`}
            <p><strong>解析：</strong>${esc(q.explanation)}</p>
          </div>
        </details>`;
      }).join('');

      quizMain.innerHTML = `
        <div class="quiz-result" tabindex="-1">
          <div class="result-hero">
            <div class="score-ring" style="--score:${percent}" role="img" aria-label="本轮答对 ${correct} 题，共 ${total} 题">
              <div><strong>${correct}</strong><span>/ ${total}</span></div>
            </div>
            <div class="result-title">
              <h3>${title}</h3>
              <p>${subtitle}</p>
            </div>
          </div>
          <div class="quiz-review" aria-label="逐题回顾">${review}</div>
          <div class="result-actions">
            <button class="btn btn-dark" id="quizRestart" type="button">${icon('reset')}重新挑战</button>
            <a class="btn btn-outline" href="#control">${icon('control')}去调参台回顾</a>
          </div>
        </div>`;
    }

    function renderQuiz() {
      if (quizState.finished) renderQuizResult();
      else renderQuizQuestion();
      renderQuizSide();
    }

    function focusQuiz(selector) {
      window.requestAnimationFrame(() => {
        const target = quizMain.querySelector(selector);
        if (target) target.focus({ preventScroll: true });
      });
    }

    quizMain.addEventListener('click', event => {
      const option = event.target.closest('[data-option]');
      if (option && !quizState.confirmed && !option.disabled) {
        quizState.selected = Number(option.dataset.option);
        renderQuiz();
        focusQuiz(`[data-option="${quizState.selected}"]`);
        return;
      }
      const confirmButton = event.target.closest('#quizConfirm');
      if (confirmButton && !confirmButton.disabled) {
        if (!quizState.confirmed) {
          if (quizState.selected === null) return;
          quizState.confirmed = true;
          quizState.answers[quizState.index] = quizState.selected;
          renderQuiz();
          focusQuiz('#quizConfirm');
        } else if (quizState.index < QUESTIONS.length - 1) {
          quizState.index += 1;
          quizState.selected = null;
          quizState.confirmed = false;
          renderQuiz();
          focusQuiz('#quizQuestion');
        } else {
          quizState.finished = true;
          renderQuiz();
          focusQuiz('.quiz-result');
        }
        return;
      }
      if (event.target.closest('#quizRestart')) {
        quizState.index = 0;
        quizState.selected = null;
        quizState.confirmed = false;
        quizState.answers = Array(QUESTIONS.length).fill(null);
        quizState.finished = false;
        renderQuiz();
        focusQuiz('#quizQuestion');
      }
    });

    renderQuiz();
  }
})();
