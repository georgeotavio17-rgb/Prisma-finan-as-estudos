// B3 COTAHIST_A2025: mercados 010, 070 e 080. Abertura e fechamento em centavos.
const dates = ["20251103", "20251104", "20251105", "20251106", "20251107", "20251110", "20251111", "20251112", "20251113", "20251114", "20251117", "20251118", "20251119", "20251121"];
const assets = {
  "PETR4": {
    "kind": "Ação",
    "expiry": null,
    "strike": 0,
    "prices": [
      [
        2988,
        3010
      ],
      [
        3000,
        3025
      ],
      [
        3030,
        3085
      ],
      [
        3098,
        3101
      ],
      [
        3122,
        3218
      ],
      [
        3230,
        3236
      ],
      [
        3254,
        3320
      ],
      [
        3326,
        3235
      ],
      [
        3236,
        3249
      ],
      [
        3260,
        3270
      ],
      [
        3276,
        3288
      ],
      [
        3270,
        3299
      ],
      [
        3280,
        3282
      ],
      [
        3256,
        3257
      ]
    ]
  },
  "VALE3": {
    "kind": "Ação",
    "expiry": null,
    "strike": 0,
    "prices": [
      [
        6510,
        6535
      ],
      [
        6485,
        6462
      ],
      [
        6461,
        6573
      ],
      [
        6576,
        6550
      ],
      [
        6485,
        6478
      ],
      [
        6506,
        6521
      ],
      [
        6521,
        6504
      ],
      [
        6526,
        6576
      ],
      [
        6576,
        6567
      ],
      [
        6485,
        6527
      ],
      [
        6560,
        6522
      ],
      [
        6445,
        6502
      ],
      [
        6502,
        6495
      ],
      [
        6455,
        6516
      ]
    ]
  },
  "PETRL330": {
    "kind": "Opção de compra (call)",
    "expiry": "20251219",
    "strike": 3250,
    "prices": [
      [
        26,
        31
      ],
      [
        30,
        31
      ],
      [
        35,
        57
      ],
      [
        61,
        68
      ],
      [
        70,
        100
      ],
      [
        106,
        107
      ],
      [
        117,
        180
      ],
      [
        180,
        133
      ],
      [
        116,
        130
      ],
      [
        131,
        140
      ],
      [
        132,
        140
      ],
      [
        127,
        144
      ],
      [
        135,
        137
      ],
      [
        110,
        105
      ]
    ]
  },
  "PETRX330": {
    "kind": "Opção de venda (put)",
    "expiry": "20251219",
    "strike": 3250,
    "prices": [
      [
        234,
        218
      ],
      [
        218,
        207
      ],
      [
        201,
        166
      ],
      [
        158,
        154
      ],
      [
        150,
        89
      ],
      [
        82,
        76
      ],
      [
        69,
        50
      ],
      [
        34,
        81
      ],
      [
        76,
        75
      ],
      [
        86,
        61
      ],
      [
        61,
        57
      ],
      [
        60,
        52
      ],
      [
        61,
        57
      ],
      [
        63,
        65
      ]
    ]
  },
  "PETRL326": {
    "kind": "Opção de compra (call)",
    "expiry": "20251219",
    "strike": 3200,
    "prices": [
      [
        39,
        42
      ],
      [
        38,
        45
      ],
      [
        45,
        77
      ],
      [
        79,
        88
      ],
      [
        88,
        130
      ],
      [
        128,
        139
      ],
      [
        148,
        213
      ],
      [
        196,
        144
      ],
      [
        144,
        159
      ],
      [
        167,
        165
      ],
      [
        167,
        169
      ],
      [
        156,
        181
      ],
      [
        173,
        164
      ],
      [
        141,
        136
      ]
    ]
  },
  "PETRX326": {
    "kind": "Opção de venda (put)",
    "expiry": "20251219",
    "strike": 3200,
    "prices": [
      [
        194,
        176
      ],
      [
        188,
        173
      ],
      [
        163,
        137
      ],
      [
        131,
        122
      ],
      [
        119,
        68
      ],
      [
        62,
        56
      ],
      [
        50,
        38
      ],
      [
        41,
        62
      ],
      [
        57,
        58
      ],
      [
        54,
        47
      ],
      [
        42,
        43
      ],
      [
        47,
        39
      ],
      [
        44,
        39
      ],
      [
        48,
        47
      ]
    ]
  }
};

const agency = document.querySelector('#agencia');
agency.innerHTML = `
<style>
#agencia .agency-office{background:radial-gradient(ellipse at top right,#26466b,transparent 65%),#101d31;color:#f5fbff;border-radius:20px;padding:clamp(18px,4vw,34px);margin-bottom:16px}
#agencia .agency-office p,#agencia .agency-office small{color:#bacde0}
#agencia .agency-scene{height:clamp(224px,43vw,350px);position:relative;overflow:hidden;border-radius:16px;isolation:isolate;perspective:950px;background:radial-gradient(ellipse at 50% 75%,#294961,#0b1426 72%)}
#agencia .agency-room{position:absolute;left:50%;top:52%;width:min(76%,470px);aspect-ratio:1.7;transform:translate(-50%,-38%) rotateX(48deg) rotateZ(var(--camera,-20deg));transform-style:preserve-3d;transition:transform .35s}
#agencia .agency-floor{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 23px,#243b4f 24px 25px),repeating-linear-gradient(0deg,#334c61 0 23px,#243b4f 24px 25px);box-shadow:0 8px #152d43,0 24px 28px #061125}
#agencia .agency-wall{position:absolute;bottom:100%;height:55%;left:0;right:0;transform-origin:bottom;transform:rotateX(-90deg);background:repeating-linear-gradient(90deg,transparent 0 15%,#1b334b 15% 16%),linear-gradient(#172d48,#43769a 74%,#1d354c 75%);border:3px solid #263d53}
#agencia .agency-wall::before{content:"";position:absolute;inset:15% 0 32%;background:repeating-linear-gradient(90deg,#a5d0ef55 0 2px,transparent 2px 9px) bottom/100% 28% no-repeat;clip-path:polygon(0 100%,0 35%,12% 35%,12% 67%,27% 67%,27% 4%,44% 4%,44% 55%,60% 55%,60% 20%,77% 20%,77% 52%,92% 52%,92% 30%,100% 30%,100% 100%)}
#agencia .agency-station{position:absolute;top:35%;width:31%;height:34%;transform-style:preserve-3d}
#agencia .agency-station.trader{left:12%;--shirt:#42cfa5}
#agencia .agency-station.risk{right:12%;--shirt:#83abff}
#agencia .agency-table{position:absolute;inset:38% 0 0;transform:translateZ(17px);background:#a47b58;border:2px solid #c29f82;border-radius:3px;box-shadow:0 5px #61452f,0 19px 15px #111d30}
#agencia .agency-monitor,#agencia .agency-person{position:absolute;transform-origin:bottom;transform:rotateX(-90deg)}
#agencia .agency-monitor{width:50%;height:39%;left:25%;top:36%;transform:translateZ(18px) rotateX(-90deg);background:#0e2132;border:3px solid #627e98;border-radius:3px;display:grid;place-items:center;color:#84ffd1;font-size:clamp(7px,1.6vw,13px);font-weight:800;line-height:1}
#agencia .agency-person{width:24%;height:76%;left:38%;bottom:61%;background:linear-gradient(transparent 36%,var(--shirt) 37% 81%,#142b47 82%);border-radius:38% 38% 17% 17%}
#agencia .agency-person::before{content:"";position:absolute;top:0;left:13%;width:74%;aspect-ratio:1;border-radius:42%;background:linear-gradient(#392e2d 0 24%,#e6ad82 25%);box-shadow:0 2px 5px #101c2d}
#agencia .agency-scene[data-signal="Compra"] .agency-monitor{border-color:#4ee7aa}
#agencia .agency-scene[data-signal="Venda"] .agency-monitor{border-color:#f4bd7b;color:#f4bd7b}
#agencia .agency-camera{position:absolute;bottom:10px;right:10px;display:flex;gap:5px}
#agencia .agency-camera button{padding:5px 11px;background:#1a314c;color:#fff}
@media(prefers-reduced-motion:reduce){#agencia .agency-room{transition:none}}
#agencia .agency-desks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:14px;margin-top:20px}
#agencia .agency-desk{padding:14px;background:#182b43;border:1px solid #395069;border-radius:12px;box-shadow:inset 0 -3px #273e54}
#agencia .agency-desk b{display:block;color:#a9f5d0;margin-top:4px}
#agencia .agency-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#agencia .agency-log{max-height:290px;overflow:auto;overflow-wrap:anywhere;padding-left:1.4rem}
#agencia .agency-log li{padding:6px 0}
#agencia .agency-chart{display:block;width:100%;height:54px;margin-top:10px}
#agencia .agency-market{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}
#agencia .agency-summary{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:14px}
#agencia .agency-summary span{flex:1 0 135px}
#agencia .agency-summary b{display:block}
</style>
<div class="agency-office">
  <h1>Agência</h1>
  <p>Replay da B3 · 3 a 21 de novembro de 2025 · Saldo fictício</p>
  <div class="agency-scene" id="agency-scene">
    <div class="agency-room" id="agency-room" aria-hidden="true">
      <div class="agency-wall"></div><div class="agency-floor"></div>
      <div class="agency-station trader"><div class="agency-person"></div><div class="agency-table"></div><div class="agency-monitor" id="agency-monitor">B3</div></div>
      <div class="agency-station risk"><div class="agency-person"></div><div class="agency-table"></div><div class="agency-monitor">RISCO</div></div>
    </div>
    <div class="agency-camera">
      <button id="agency-left" type="button" aria-label="Girar escritório à esquerda">↶</button>
      <button id="agency-right" type="button" aria-label="Girar escritório à direita">↷</button>
    </div>
  </div>
  <div class="agency-desks">
    <div class="agency-desk"><small>Agente trader</small><b id="agency-status">Pregão carregado</b><span id="agency-day"></span></div>
    <div class="agency-desk"><small>Gerente de risco</small><b id="agency-risk">Aguardando ordem</b><span>Uma posição por vez</span></div>
  </div>
</div>
<div class="agency-market">
  <div class="card">
    <h2>Mercado</h2>
    <label for="agency-asset">Ativo no gráfico</label><select id="agency-asset"></select>
    <p id="agency-spec"></p>
    <div class="agency-summary"><span>Fechamento <b id="agency-price"></b></span><span>Posição <b id="agency-position"></b></span></div>
    <canvas class="agency-chart" id="agency-chart" width="360" height="54" aria-hidden="true"></canvas>
    <div class="agency-actions">
      <button id="agency-next" type="button">Avançar pregão</button>
      <button id="agency-play" class="ghost" type="button">Reproduzir</button>
      <button id="agency-reset" class="ghost" type="button">Reiniciar</button>
    </div>
  </div>
  <div class="card">
    <h2>Resultado do agente</h2>
    <div class="agency-summary">
      <span>Caixa <b id="agency-cash"></b></span>
      <span>Patrimônio <b id="agency-equity"></b></span>
      <span>Resultado da sessão <b id="agency-result"></b></span>
      <span>Operações encerradas <b id="agency-closed"></b></span>
    </div>
    <p id="agency-feedback" role="status">Inicie o replay para o agente analisar os ativos.</p>
    <details><summary>Como o agente decide</summary><p>Compara os fechamentos dos últimos três pregões. Busca ações em alta e opções cujo prêmio suba na direção esperada para o papel-base. Sai por reversão, perda de 3% ou ganho de 6% no fechamento, ou para encerrar a sessão. A execução ocorre na abertura seguinte e pode sair a outro preço. Cada entrada usa um lote de 100 unidades, com limite de 70% do caixa para ações e 5% para opções. O agente vende para encerrar suas posições. Taxa simulada de 0,1% por ordem.</p></details>
  </div>
</div>
<div class="card"><h2>Diário do agente</h2><ol class="agency-log" id="agency-history"><li>Nenhuma decisão registrada.</li></ol></div>
<p><small>Fonte: <a href="https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/cotacoes-historicas/" target="_blank" rel="noopener">B3 COTAHIST 2025</a>. Um passo por pregão. Operações simuladas a partir de fechamentos e aberturas diários.</small></p>
`;

const ui = id => agency.querySelector('#agency-' + id);
const money = cents => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const date = raw => raw.slice(6, 8) + '/' + raw.slice(4, 6) + '/' + raw.slice(0, 4);
const initialCash = 1000000;
const fee = gross => Math.round(gross / 1000);
let day = 0;
let cash = initialCash;
let holding = null;
let closed = 0;
let wins = 0;
let pending = null;
let timer = null;
let history = [];
const canAdvance = () => day < dates.length - 1;

for (const [code, asset] of Object.entries(assets)) {
  ui('asset').add(new Option(code + ' · ' + asset.kind, code));
}

function drawChart(asset) {
  const canvas = ui('chart');
  const context = canvas.getContext('2d');
  const closes = asset.prices.slice(0, day + 1).map(row => row[1]);
  const min = Math.min(...closes);
  const span = Math.max(1, Math.max(...closes) - min);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  context.strokeStyle = getComputedStyle(agency).getPropertyValue('--accent').trim() || '#198462';
  context.lineWidth = 3;
  closes.forEach((price, index) => {
    const x = 4 + index * (canvas.width - 8) / (dates.length - 1);
    const y = 48 - (price - min) / span * 42;
    if (index === 0) context.moveTo(x - 2, y);
    context.lineTo(x, y);
  });
  context.stroke();
}

function render() {
  const code = ui('asset').value;
  const asset = assets[code];
  const equity = cash + (holding ? holding.qty * assets[holding.code].prices[day][1] : 0);
  const result = equity - initialCash;
  ui('day').textContent = date(dates[day]) + ' · ' + (day + 1) + ' de ' + dates.length;
  ui('status').textContent = !canAdvance() ? 'Replay encerrado' : timer ? 'Reproduzindo pregões' : 'Pregão pausado';
  ui('spec').textContent = asset.expiry ? asset.kind + ' · Exercício ' + money(asset.strike) + ' · Vence em ' + date(asset.expiry) : 'Ação no mercado à vista';
  ui('price').textContent = money(asset.prices[day][1]);
  ui('position').textContent = (holding?.code === code ? holding.qty : 0) + ' unidades';
  ui('cash').textContent = money(cash);
  ui('equity').textContent = money(equity);
  ui('next').disabled = !canAdvance();
  ui('play').disabled = !canAdvance();
  ui('play').textContent = timer ? 'Pausar agente' : day ? 'Retomar agente' : 'Iniciar agente';
  ui('result').textContent = (result > 0 ? '+' : '') + money(result);
  ui('closed').textContent = closed + (closed ? ' · ' + wins + ' com lucro' : '');
  ui('scene').dataset.signal = pending?.side || '';
  ui('monitor').textContent = pending?.code || holding?.code || 'B3';
  drawChart(asset);
}

function announce(message, risk) {
  ui('feedback').textContent = message;
  ui('risk').textContent = risk;
}

function record(message) {
  history.unshift(date(dates[day]) + ' · ' + message);
  ui('history').replaceChildren(...history.map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
}

const lookback = 2;
const percent = ratio => (ratio * 100).toFixed(2).replace('.', ',') + '%';

function trend(code) {
  const { prices } = assets[code];
  return prices[day][1] / prices[day - lookback][1] - 1;
}

function direction(code) {
  if (!assets[code].expiry) return trend(code);
  const isPut = assets[code].kind.includes('(put)');
  return trend('PETR4') * (isPut ? -1 : 1);
}

function queue(side, code, reason) {
  pending = { side, code };
  const message = side + ' de ' + code + ' na próxima abertura. ' + reason;
  announce(message, 'Ordem em análise');
  record(message);
}

function analyze() {
  if (!canAdvance()) return;
  if (day < lookback) {
    const message = 'Aguardando três fechamentos para medir a tendência.';
    announce(message, 'Aguardando sinal');
    record(message);
    return;
  }

  const lastDecision = day === dates.length - 2;
  if (holding) {
    const { code, qty, cost } = holding;
    const mark = assets[code].prices[day][1] * qty;
    const change = (mark - fee(mark)) / cost - 1;
    const reversed = trend(code) <= 0 || direction(code) <= 0;
    if (lastDecision || change <= -0.03 || change >= 0.06 || reversed) {
      const reason = lastDecision ? 'Encerramento da sessão histórica.' :
        change <= -0.03 ? 'Perda indicada no fechamento de ' + percent(change) + '.' :
        change >= 0.06 ? 'Ganho indicado no fechamento de ' + percent(change) + '.' :
        'A tendência de entrada perdeu força.';
      queue('Venda', code, reason);
      return;
    }
    const message = 'Mantém ' + code + '. Resultado estimado se vendesse no fechamento: ' + percent(change) + '.';
    announce(message, 'Posição monitorada');
    record(message);
    return;
  }

  if (!lastDecision) {
    const candidates = Object.keys(assets).map(code => ({
      code, momentum: trend(code), underlying: direction(code),
    })).filter(signal => signal.momentum > 0 && signal.underlying >= 0.005)
      .sort((a, b) => b.underlying - a.underlying || b.momentum - a.momentum);

    const candidate = candidates.find(({code}) => {
      const gross = assets[code].prices[day][1] * 100;
      return gross + fee(gross) <= budget(code);
    });
    if (candidate) {
      queue('Compra', candidate.code, 'Tendência favorável de ' + percent(candidate.underlying) +
        ' e alta de ' + percent(candidate.momentum) + ' no ativo analisado.');
      return;
    }
  }
  const message = lastDecision ? 'Sessão terminando, sem novas entradas.' :
    'Sem entrada. Nenhum sinal passou pelos critérios de tendência e risco.';
  announce(message, 'Sem ordem');
  record(message);
}

function budget(code) {
  return Math.floor(cash * (assets[code].expiry ? 0.05 : 0.70));
}

function execute() {
  if (!pending) return;
  const { code, side } = pending;
  pending = null;
  const buying = side === 'Compra';
  const qty = buying ? 100 : holding.qty;
  const price = assets[code].prices[day][0];
  const gross = price * qty;
  const charge = fee(gross);
  if (buying && gross + charge > budget(code)) {
    const message = 'Compra de ' + code + ' bloqueada pelo limite de exposição na abertura.';
    announce(message, 'Ordem bloqueada');
    record(message);
    return;
  }
  let outcome = '';
  if (buying) {
    const cost = gross + charge;
    cash -= cost;
    holding = { code, qty, cost };
  } else {
    const received = gross - charge;
    const realized = received - holding.cost;
    cash += received;
    holding = null;
    closed += 1;
    if (realized > 0) wins += 1;
    outcome = ' Resultado líquido: ' + money(realized) + '.';
  }
  const message = side + ' executada: ' + qty + ' ' + code + ' a ' + money(price) +
    ' por unidade. Taxa ' + money(charge) + '.' + outcome;
  announce(message, 'Ordem executada');
  record(message);
}

function stop() {
  clearInterval(timer);
  timer = null;
}

function advance() {
  if (!canAdvance()) return;
  day += 1;
  execute();
  if (canAdvance()) analyze();
  else stop();
  render();
}

function reset() {
  stop();
  day = 0;
  cash = initialCash;
  holding = null;
  closed = 0;
  wins = 0;
  pending = null;
  history = [];
  ui('history').innerHTML = '<li>Nenhuma decisão registrada.</li>';
  announce('Inicie o replay para o agente analisar os ativos.', 'Aguardando sinal');
  render();
}

ui('asset').addEventListener('change', render);
ui('next').addEventListener('click', advance);
ui('play').addEventListener('click', () => {
  if (timer) stop();
  else if (canAdvance()) timer = setInterval(advance, 2400);
  render();
});
ui('reset').addEventListener('click', () => {
  if ((day || pending || history.length) && !confirm('Reiniciar o replay e apagar as ordens desta sessão?')) return;
  reset();
});
let camera = -20;
function rotate(delta) {
  camera = Math.max(-35, Math.min(35, camera + delta));
  ui('room').style.setProperty('--camera', camera + 'deg');
}
ui('left').addEventListener('click', () => rotate(-15));
ui('right').addEventListener('click', () => rotate(15));
new MutationObserver(() => {
  if (!agency.closest('#appView').classList.contains('hidden')) return;
  reset();
}).observe(agency.closest('#appView'), { attributes: true, attributeFilter: ['class'] });
new MutationObserver(() => {
  if (!agency.classList.contains('hidden')) return;
  stop();
  render();
}).observe(agency, { attributes: true, attributeFilter: ['class'] });
render();
