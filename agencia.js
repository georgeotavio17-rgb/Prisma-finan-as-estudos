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
  <div class="agency-desks">
    <div class="agency-desk"><small>Mesa de operações</small><b id="agency-status">Pregão carregado</b><span id="agency-day"></span></div>
    <div class="agency-desk"><small>Gerente de risco</small><b id="agency-risk">Aguardando ordem</b><span>100 unidades por lote</span></div>
  </div>
</div>
<div class="agency-market">
  <div class="card">
    <h2>Mercado</h2>
    <label for="agency-asset">Ativo</label><select id="agency-asset"></select>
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
    <h2>Boleta simulada</h2>
    <div class="agency-summary"><span>Caixa <b id="agency-cash"></b></span><span>Patrimônio <b id="agency-equity"></b></span></div>
    <label for="agency-lots">Lotes de 100 unidades</label><input id="agency-lots" type="number" min="1" max="1000" step="1" value="1">
    <div class="agency-actions">
      <button id="agency-buy" type="button">Comprar</button>
      <button id="agency-sell" type="button">Vender posição</button>
      <button id="agency-cancel" class="ghost" type="button" hidden>Cancelar ordem</button>
    </div>
    <p id="agency-feedback" role="status">A ordem será executada na próxima abertura, se aprovada.</p>
    <small>Taxa simulada de 0,1% por ordem. Execução ao preço histórico de abertura, sem modelar fila ou spread.</small>
  </div>
</div>
<div class="card"><h2>Histórico de ordens</h2><ol class="agency-log" id="agency-history"><li>Nenhuma ordem enviada.</li></ol></div>
<p><small>Fonte: <a href="https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/cotacoes-historicas/" target="_blank" rel="noopener">B3 COTAHIST 2025</a>. Um passo por pregão. As posições podem ser encerradas por venda durante o replay.</small></p>
`;

const ui = id => agency.querySelector('#agency-' + id);
const money = cents => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const date = raw => raw.slice(6, 8) + '/' + raw.slice(4, 6) + '/' + raw.slice(0, 4);
const initialCash = 1000000;
const fee = gross => Math.round(gross / 1000);
let day = 0;
let cash = initialCash;
let positions = {};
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
  const equity = Object.entries(positions).reduce((sum, [symbol, qty]) => sum + qty * assets[symbol].prices[day][1], cash);
  ui('day').textContent = date(dates[day]) + ' · ' + (day + 1) + ' de ' + dates.length;
  ui('status').textContent = !canAdvance() ? 'Replay encerrado' : timer ? 'Reproduzindo pregões' : 'Pregão pausado';
  ui('spec').textContent = asset.expiry ? asset.kind + ' · Exercício ' + money(asset.strike) + ' · Vence em ' + date(asset.expiry) : 'Ação no mercado à vista';
  ui('price').textContent = money(asset.prices[day][1]);
  ui('position').textContent = (positions[code] || 0) + ' unidades';
  ui('cash').textContent = money(cash);
  ui('equity').textContent = money(equity);
  ui('next').disabled = !canAdvance();
  ui('play').disabled = !canAdvance();
  ui('play').textContent = timer ? 'Pausar' : 'Reproduzir';
  ui('buy').disabled = Boolean(pending) || !canAdvance();
  ui('sell').disabled = Boolean(pending) || !canAdvance();
  ui('cancel').hidden = !pending;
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

function queue(side) {
  const lots = ui('lots');
  if (!lots.value || !lots.checkValidity()) {
    lots.reportValidity();
    return;
  }
  if (pending || !canAdvance()) return;
  const code = ui('asset').value;
  const qty = lots.valueAsNumber * 100;
  if (side === 'Venda' && qty > (positions[code] || 0)) {
    const message = 'Venda bloqueada por falta de posição em ' + code + '.';
    announce(message, 'Ordem bloqueada');
    record(message);
    return;
  }
  pending = { code, qty, side };
  const message = side + ' de ' + qty + ' ' + code + ' aguardando a próxima abertura.';
  announce(message, 'Ordem pendente');
  record(message);
  render();
}

function execute() {
  if (!pending) return;
  const { code, qty, side } = pending;
  pending = null;
  const buying = side === 'Compra';
  const price = assets[code].prices[day][0];
  const gross = price * qty;
  const charge = fee(gross);
  if (buying && gross + charge > cash) {
    const message = 'Compra de ' + code + ' bloqueada. Caixa insuficiente na abertura.';
    announce(message, 'Ordem bloqueada');
    record(message);
    return;
  }
  cash += (buying ? -gross : gross) - charge;
  positions[code] = (positions[code] || 0) + (buying ? qty : -qty);
  const message = side + ' de ' + qty + ' ' + code + ' a ' + money(price) + ' por unidade. Taxa ' + money(charge) + '.';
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
  if (!canAdvance()) stop();
  render();
}

function reset() {
  stop();
  day = 0;
  cash = initialCash;
  positions = {};
  pending = null;
  history = [];
  ui('history').innerHTML = '<li>Nenhuma ordem enviada.</li>';
  announce('A ordem será executada na próxima abertura, se aprovada.', 'Aguardando ordem');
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
ui('buy').addEventListener('click', () => queue('Compra'));
ui('sell').addEventListener('click', () => queue('Venda'));
ui('cancel').addEventListener('click', () => {
  if (!pending) return;
  record('Ordem de ' + pending.code + ' cancelada.');
  pending = null;
  announce('Ordem cancelada.', 'Aguardando ordem');
  render();
});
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
