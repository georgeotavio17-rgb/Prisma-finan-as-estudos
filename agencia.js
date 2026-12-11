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
#agencia .agency-scene{position:relative;overflow:hidden;border-radius:16px;isolation:isolate;background:#0b1425;border:1px solid #40536a}
#agencia .agency-room{display:block;width:100%;height:auto;aspect-ratio:940 / 540;cursor:grab;touch-action:pan-y}
#agencia .agency-room:active{cursor:grabbing}
#agencia .agency-controlbar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#agencia .agency-controlbar button{background:#203a52;color:#eaf3ff;border:1px solid #57728a;border-radius:9px;padding:9px 12px;min-height:42px}
#agencia .agency-controlbar button[aria-pressed="true"]{border-color:#e5c57e;color:#ffe2a7;background:#334b5b}
#agencia .agency-controlbar button:disabled{opacity:.4;cursor:not-allowed}
#agencia .agency-scene-caption{margin:10px 0;color:#c8d8e8;font-size:.88rem}
#agencia .agency-activity-banner{background:#132942;border:1px solid #456c8a;border-left:4px solid #d7b66d;border-radius:10px;padding:12px;margin:10px 0;color:#e9f4ff}
#agencia .agency-activity-banner strong{color:#f4dca2;display:block;margin-bottom:4px}
#agencia .agency-activity-banner span{display:block;font-size:.9rem}
#agencia .agency-hotspot[data-animation="event"]{border-color:#f7c66a;background:#745727;box-shadow:0 0 12px #e3b65099}
#agencia .agency-hotspot[data-animation="meeting"]{border-color:#b5a8ef;background:#453b6b}
#agencia .agency-hotspots{position:absolute;top:0;left:0;width:100%;aspect-ratio:940 / 540;pointer-events:none}
#agencia .agency-hotspot{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;display:flex;align-items:center;gap:5px;max-width:145px;min-height:28px;padding:5px 9px;background:#101e31ed;color:#f2f6ff;border:1px solid #bca06b;border-radius:7px;font-size:11px;white-space:nowrap;box-shadow:0 2px 9px #0008}
#agencia .agency-hotspot[aria-pressed="true"]{border-color:#e7c98c;background:#29435b;box-shadow:0 0 0 2px #d8b66c66}
#agencia .agency-hotspot:focus-visible,#agencia .agency-agent-tile:focus-visible{outline:2px solid #8af4cc;outline-offset:3px}
#agencia .agency-hotspot .office-number{color:#e7c98c;font-weight:800} #agencia .agency-hotspot::after{content:'';width:7px;height:7px;border-radius:50%;background:#8192a4;flex:none}#agencia .agency-hotspot[data-office-state='recorded']::after{background:#82d6ad}#agencia .agency-hotspot[data-office-state='position']::after{background:#efc97d}
#agencia .agency-agent-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:12px 0}
#agencia .agency-agent-tile{background:#182b43;color:#e8f2ff;border:1px solid #395069;border-radius:10px;padding:10px;text-align:left;min-height:72px;white-space:normal}
#agencia .agency-agent-tile[aria-pressed="true"]{border-color:#dfbd78;background:#253d55}
#agencia .agency-agent-tile strong,#agencia .agency-agent-tile small{display:block}
#agencia .agency-agent-tile small{margin-top:5px;line-height:1.3}
#agencia .agency-agent-detail{border:1px solid #567088;background:#13243a;border-radius:14px;padding:16px;margin:12px 0}
#agencia .agency-agent-detail h2{margin:0 0 6px;color:#f8e6bb;font-size:1.3rem}
#agencia .agency-agent-detail ul{margin:8px 0;padding-left:1.2rem;overflow-wrap:anywhere}
#agencia .agency-agent-detail li{margin:7px 0;color:#e7effa}
#agencia .agency-agent-detail .office-meta{color:#bacde0;font-size:.82rem}
#agencia .agency-agent-detail button{background:#263e56;color:#f7f1e2;border:1px solid #668098}
@media(max-width:580px){#agencia .agency-hotspot .office-short{display:none}#agencia .agency-hotspot{min-height:28px;min-width:28px;justify-content:center;padding:4px 7px}#agencia .agency-agent-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
#agencia .agency-camera{position:absolute;right:12px;bottom:12px;display:flex;gap:6px}
#agencia .agency-camera button{width:42px;min-height:42px;padding:0;background:#172b43;color:#ecf5ff;border:1px solid #45617a;font-size:19px}
#agencia .agency-camera button:hover{background:#294b60}
#agencia .agency-camera button:focus-visible{outline:2px solid #8af4cc;outline-offset:2px}
@media(max-width:480px){#agencia .agency-camera{position:static;justify-content:end;padding:0 8px 8px}}
#agencia .agency-desks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:14px;margin-top:20px}
#agencia .agency-desk{padding:14px;background:#182b43;border:1px solid #395069;border-radius:12px;box-shadow:inset 0 -3px #273e54}
#agencia .agency-desk b{display:block;color:#a9f5d0;margin-top:4px}
#agencia .agency-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#agencia .agency-modes{margin-bottom:16px}
#agencia .agency-modes button[aria-pressed="false"]{background:#233851;color:#e4f0fd}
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
  <p id="agency-subtitle">Mercado atual da B3 · Dinheiro fictício</p>
  <div class="agency-actions agency-modes" role="group" aria-label="Modo da agência">
    <button id="agency-mode-server" type="button" aria-pressed="true">Pregão no servidor</button>
    <button id="agency-mode-live" type="button" aria-pressed="false">Teste no navegador</button>
    <button id="agency-mode-replay" type="button" aria-pressed="false">Replay histórico</button>
  </div>
  <div class="agency-scene" id="agency-hq-host">
    <canvas class="agency-room" id="agency-room" width="940" height="540" role="img" aria-label="Escritório 3D do Prisma com cinco estações de trabalho"></canvas>
    <div class="agency-hotspots" id="agency-office-hotspots" role="group" aria-label="Selecionar estação do agente"></div>
    <div class="agency-camera">
      <button id="agency-left" type="button" aria-label="Girar escritório à esquerda">↶</button>
      <button id="agency-right" type="button" aria-label="Girar escritório à direita">↷</button>
      <button id="agency-zoom-out" type="button" aria-label="Diminuir zoom">−</button><button id="agency-zoom-in" type="button" aria-label="Aumentar zoom">+</button><button id="agency-camera-reset" type="button" aria-label="Restaurar câmera">⌂</button>
    </div>
  </div>
  <p id="agency-hq-status" class="agency-scene-caption" role="status">Preparando Prisma HQ tridimensional…</p>
  <div class="agency-controlbar" role="group" aria-label="Controles do escritório animado">
    <button id="agency-office-play" type="button" aria-pressed="true">⏸ Pausar animação</button>
    <button id="agency-office-auto" type="button" aria-pressed="true">● Rotina automática ligada</button>
    <button id="agency-office-meeting" type="button" aria-pressed="false">◉ Reunião demonstrativa</button>
    <button id="agency-office-replay-events" type="button" aria-pressed="false" disabled>▶ Reproduzir decisões</button>
    <button id="agency-office-follow" type="button" aria-pressed="false" disabled>◎ Seguir agente</button>
  </div>
  <div class="agency-activity-banner" aria-live="polite"><strong id="agency-office-live-title">Escritório · animação ilustrativa</strong><span id="agency-office-live-event">No modo servidor, os agentes se movimentam ao receber novos registros. Reuniões demonstrativas continuam disponíveis separadamente.</span></div>
  <p class="agency-scene-caption"><small>Arraste horizontalmente para girar, use +/− para aproximar e clique em um personagem. Reproduzir decisões encena os registros reais do pregão selecionado; reunião e gestos são demonstrativos.</small></p>
  <div class="agency-agent-grid" id="agency-office-agents" role="group" aria-label="Agentes do escritório"></div>
  <section class="agency-agent-detail" id="agency-office-detail" aria-label="Detalhes do agente" hidden><h2 id="agency-office-name"></h2><p id="agency-office-meta" class="office-meta" role="status"></p><ul id="agency-office-events"></ul><button id="agency-office-close" type="button">Fechar detalhes</button></section>
  <div class="agency-desks">
    <div class="agency-desk"><small>Agente trader</small><b id="agency-status">Pregão carregado</b><span id="agency-day"></span></div>
    <div class="agency-desk"><small>Gerente de risco</small><b id="agency-risk">Aguardando ordem</b><span>Uma posição por vez</span></div>
  </div>
</div>
<div id="agency-server">
  <div class="agency-market">
    <div class="card">
      <h2>Sessão da B3</h2>
      <p id="agency-server-status" role="status">Consultando o servidor…</p>
      <p id="agency-server-coverage"></p>
      <label for="agency-server-day">Pregão</label><select id="agency-server-day" disabled></select>
      <div class="agency-actions"><button id="agency-server-refresh" class="ghost" type="button">Atualizar</button></div>
    </div>
    <div class="card">
      <h2>Comparação dos agentes</h2>
      <ul id="agency-server-agents"></ul>
      <small>O servidor acompanha o mercado com o Prisma fechado. Os agentes começam cada sessão com o mesmo saldo fictício. Execução estimada pela próxima cotação válida da brapi, com taxa de 0,1% e ajuste adverso de 0,05%.</small>
    </div>
  </div>
  <div class="card"><h2>Agente Supervisor</h2><p>Auditoria independente · capital fictício · atualização a cada 5 minutos durante o horário programado.</p><ul id="agency-server-supervisor" aria-live="polite"><li>Aguardando relatório.</li></ul><small>Histórico de até 30 pregões encerrados sem posições ou ordens pendentes. Fator de lucro calculado apenas sobre operações V3 encerradas em pregões finalizados; resultados não garantem ganhos futuros.</small></div>
  <div class="card"><h2>Laboratório de Aprendizado de Máquina</h2><p>Previsões experimentais de retorno positivo após custos, horizonte de 15 minutos. Não enviam ordens.</p><ul id="agency-server-ml" aria-live="polite"><li>Aguardando coleta.</li></ul><small>Treinamento regularizado e validação em dias posteriores, com referência de probabilidade constante. Resultados experimentais não representam rentabilidade.</small></div>
  <div class="card"><h2>Agente Pesquisador de IA</h2><p>Laboratório de estratégias: regressão logística, Random Forest e XGBoost. Avaliação independente, sem envio de ordens.</p><ul id="agency-server-research" aria-live="polite"><li>Aguardando relatório.</li></ul><small>Seleção pela validação cronológica, com teste separado. P&amp;L hipotético em sinais de horizonte fixo, não um backtest de carteira.</small></div>
  <div class="card"><h2>Universo de mercado e qualidade dos dados</h2><p>Ativos em pesquisa separados dos ativos autorizados para operações simuladas.</p><ul id="agency-server-universe" aria-live="polite"><li>Aguardando dados.</li></ul><small>Controles: moeda, preço, abertura, horário, duplicatas, volume ausente e intervalos de cobertura. Cotações de teste não equivalem a dados de bolsa em tempo real certificados.</small></div>
  <div class="card"><h2>Motor de indicadores técnicos</h2><p>Observações de intervalos concluídos de 5 minutos · indicadores indisponíveis durante aquecimento ou lacunas.</p><ul id="agency-server-indicators" aria-live="polite"><li>Aguardando dados.</li></ul><small>ATR observado e VWAP aproximado a partir de cotações amostradas; não são indicadores certificados de negócios da B3.</small></div>
  <div class="card"><h2>Histórico diário e backtesting</h2><p>Importação de arquivos COTAHIST autorizados (ZIP/TXT). Histórico diário separado da simulação intradiária.</p><ul id="agency-server-history"><li>Aguardando importação.</li></ul><h3>Indicadores diários — último registro</h3><ul id="agency-server-daily-indicators"></ul><h3>Experimentos históricos</h3><ul id="agency-server-backtest"></ul><small>Preços brutos sujeitos a eventos societários. Backtests históricos não são resultados operacionais.</small></div>
  <div class="card"><h2>Coordenação autônoma · Aprendizado Contínuo 2.0</h2><p>Fila persistente do servidor. A auditoria de perdas, qualidade dos dados e comparação prospectiva são atualizadas automaticamente após o fechamento. Sem promoção automática.</p><ul id="agency-server-tasks" aria-live="polite"><li>Consultando tarefas...</li></ul></div>
  <div class="card"><h2>Agente Estrategista Quantitativo</h2><p>Laboratório de hipóteses fixas · avaliação histórica e prospectiva independente · sem envio de ordens.</p><ul id="agency-server-quant" aria-live="polite"><li>Aguardando relatório.</li></ul><small>Retornos de carteira hipotética com exposição igualmente distribuída, custos estimados e teste de estresse. 2026 é diagnóstico; aprovação futura exige dados inéditos. Nenhuma promoção automática.</small></div>
  <div class="card"><h2>Diário do servidor</h2><ol class="agency-log" id="agency-server-journal"></ol></div>
</div>
<div id="agency-live" hidden>
  <div class="agency-market">
    <div class="card">
      <h2>Cotações atuais</h2>
      <p id="agency-live-status" role="status"></p>
      <div id="agency-live-quotes"></div>
      <div class="agency-actions">
        <button id="agency-live-toggle" type="button">Iniciar agentes</button>
        <button id="agency-live-refresh" class="ghost" type="button">Consultar agora</button>
      </div>
      <p><small>Fonte: brapi. Horário de Brasília. As cotações podem chegar com atraso. A consulta automática roda a cada 60 segundos com o Prisma aberto.</small></p>
    </div>
    <div class="card">
      <h2>Comparação dos agentes</h2>
      <div id="agency-live-agents"></div>
      <small>Cada agente começa com R$ 10.000 fictícios. Execução estimada na próxima cotação inédita, com taxa de 0,1% e ajuste adverso de 0,05% com arredondamento ao centavo. O histórico fica neste navegador.</small>
    </div>
  </div>
  <div class="card"><h2>Diário do mercado atual</h2><ol class="agency-log" id="agency-live-journal"></ol></div>
</div>
<div id="agency-replay" hidden>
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
</div>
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
  drawOffice();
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
function drawOffice() {
  if(officeHQ){
    try{
      const points=officeHQ.render({camera,zoom:officeZoom,follow:officeFollow,selected:officeSelection,motion:officeMotion,pulse:officePulse,visualTime:officeVisualTime,animating:officeAnimating,meeting:officeMeeting||!!officeAutoConversation,reports:mode==='server'?officeReports:{},bannerTitle:ui('office-live-title').textContent,bannerMessage:ui('office-live-event').textContent});
      if(points){for(const a of officeAgents){const p=points[a.id],b=ui('office-hotspots').querySelector('[data-agent="'+a.id+'"]');if(b&&p){b.style.left=p.x+'%';b.style.top=p.y+'%';b.style.visibility=p.visible?'visible':'hidden';b.dataset.animation=officeVisualTime<(officePulse[a.id]||0)?'event':officeMeeting?'meeting':'idle';}}return;}
    }catch(error){officeHQFallback('Renderização tridimensional indisponível.');}
  }
  const canvas = ui('room');
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const radians = camera * Math.PI / 180;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const scale = 2.98*officeZoom;
  const followed=officeFollow&&officeSelection?officeMotion[officeSelection]:null;
  const fx=followed?followed.x:0,fz=followed?followed.z:0;
  const project = ([x, y, z]) => [
    width * .51 + ((x-fx) * cos - (z-fz) * sin) * scale,
    height * .56 + (((x-fx) * sin + (z-fz) * cos) * .46 - y * .89) * scale,
  ];
  const depth = ([x, y, z]) => (x * sin + z * cos) * .89 + y * .46;
  const palette = {
    slab: ['#4a5464', '#2c3448', '#353e54'],
    wood: ['#c89667', '#906448', '#a87753'],
    oak: ['#866247', '#51392e', '#654735'],
    frame: ['#46566a', '#202d43', '#2b3d55'],
    wall: ['#a5b9cb', '#485d76', '#637991'],
    glass: ['#567a9c', '#304b70', '#355b83'],
    linen: ['#f2d9ae', '#a98662', '#c8a57d'],
    navy: ['#4b5f78', '#253348', '#34445d'],
    green: ['#68baa4', '#286c65', '#3d9c83'],
    skin: ['#ffd4ac', '#b67c60', '#eab08a'],
    hair: ['#593e42', '#2d2431', '#3d2b38'],
    moss: ['#7bb891', '#2f6d54', '#4b8f69'],
    light: ['#fff2cc', '#dfb874', '#ffe0a2'],
    violet: ['#b7a0df','#574678','#8169a8'], gold: ['#dfbf7b','#826331','#b39254'], cyan: ['#81cfe2','#356c88','#4a96b0'],
  };
  let surfaces = [];

  function polygon(points, color) {
    const [first, ...rest] = points.map(project);
    ctx.beginPath();
    ctx.moveTo(...first);
    for (const point of rest) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function surface(points, color, detail) {
    surfaces.push({
      order: points.reduce((sum, point) => sum + depth(point), 0) / points.length,
      draw() { polygon(points, color); detail?.(); },
    });
  }

  function box(x, y, z, w, h, d, material, frontDetail) {
    const [top, side, front] = palette[material];
    const x2 = x + w;
    const y2 = y + h;
    const z2 = z + d;
    surface([[x,y2,z],[x2,y2,z],[x2,y2,z2],[x,y2,z2]], top);
    surface([[x2,y,z],[x2,y2,z],[x2,y2,z2],[x2,y,z2]], side);
    surface([[x,y,z2],[x,y2,z2],[x2,y2,z2],[x2,y,z2]], front, frontDetail);
  }

  function flush() {
    surfaces.sort((a, b) => a.order - b.order).forEach(face => face.draw());
    surfaces = [];
  }

  function line(points, color, weight) {
    ctx.beginPath();
    points.map(project).forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function screen(x, y, z, w, h, code, label, large = false) {
    const sale = mode === 'server' ? false : mode === 'live' ? paper.agents.some(agent => agent.pending?.side === 'Venda') : pending?.side === 'Venda';
    const accent = sale ? '#ffce94' : '#8af4cc';
    box(x, y, z, w, h, 1.5, 'frame', () => {
      const face = z + 1.51;
      polygon([[x+1,y+1,face],[x+1,y+h-1,face],[x+w-1,y+h-1,face],[x+w-1,y+1,face]], '#0a192b');
      const closes = mode === 'server' ? [] : mode === 'live' ? (paper.samples[code] || []).map(sample => sample.price) :
        assets[code].prices.slice(Math.max(0, day - 8), day + 1).map(row => row[1]);
      const min = Math.min(...closes);
      const span = Math.max(...closes) - min || 1;
      for (const fraction of [.18,.36,.54]) {
        line([[x+2,y+h*fraction,face],[x+w-2,y+h*fraction,face]], '#23394c', .7);
      }
      line(closes.length > 1 ? closes.map((price, index) => [
        x+2+(w-4)*index/(closes.length-1), y+h*(.16+.37*(price-min)/span), face,
      ]) : [[x+2,y+h*.26,face],[x+w-2,y+h*.26,face]], accent, large ? 2.4 : 1.6);
      const [tx, ty] = project([x+2,y+h*.69,face]);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(Math.atan2(sin * .46, cos));
      ctx.font = '700 ' + (large ? 12 : 8) + 'px system-ui';
      ctx.fillStyle = accent;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });
  }

  function plant(x, z) {
    box(x, 0, z, 8, 8, 8, 'linen');
    box(x+2, 8, z+2, 4, 8, 4, 'moss');
    box(x-2, 12, z+1, 10, 5, 6, 'moss');
    box(x+3, 16, z-1, 7, 7, 8, 'moss');
    box(x+1, 14, z+5, 8, 5, 5, 'moss');
  }

  function station(x, z, title, material, code) {
    polygon([[x-4,.03,z-4],[x+49,.03,z-4],[x+49,.03,z+34],[x-4,.03,z+34]], '#37485c');
    box(x+2, 0, z+2, 4, 16, 16, 'frame');
    box(x+38, 0, z+2, 4, 16, 16, 'frame');
    box(x, 16, z, 44, 2.5, 20, 'wood');
    box(x+4, 18.5, z+5, 11, 1, 5, 'navy');
    box(x+8, 19.5, z+6, 3, 4, 2, 'frame');
    screen(x+2, 23, z+4, 16, 10, code, code);
    box(x+24, 18.5, z+5, 11, 1, 5, 'navy');
    box(x+28, 19.5, z+6, 3, 4, 2, 'frame');
    screen(x+21, 23, z+4, 17, 10, code, title);
    box(x+9, 18.5, z+13, 17, .8, 4, 'frame');
    box(x+30, 18.5, z+14, 5, .8, 3, 'linen');
    box(x+36, 18.5, z+11, 2.8, 3, 3, 'green');
    box(x+18, 0, z+19.5, 7, 8, 7, 'frame');
    box(x+14, 8, z+16.5, 15, 2, 12, 'navy');
    // Character is rendered separately so it can leave the station.
    box(x+14, 10, z+26.5, 15, 12, 3, 'navy');
    box(x+15, 20, z+29, 13, 1, .7, material);
  }

  function avatar(agent,index){
    const m=officeMotion[agent.id],x=m.x,z=m.z,phase=officeVisualTime*.007+index*1.4;
    const event=officeVisualTime<(officePulse[agent.id]||0);
    if(m.seated){
      const bob=officeAnimating?Math.sin(phase)*.45:0;
      const arm=officeAnimating?Math.sin(phase*2)*1.7:0;
      box(x-5.5,10,z-3,11,12,8,agent.material);
      box(x-7.5,12,z-7+arm,3,7,8,agent.material);
      box(x+4.5,12,z-7-arm,3,7,8,agent.material);
      box(x-7,18,z-9+arm,3,2.2,3,'skin');
      box(x+5,18,z-9-arm,3,2.2,3,'skin');
      box(x-3.5,22+bob,z-2.5,7,7,7,'skin');
      box(x-3.8,28+bob,z-2.8,7.6,2,7.6,'hair');
      if(event)box(x-3,33+bob,z-2,6,2,3,'light');
    } else {
      const walking=m.path.length>0;
      const step=walking?Math.sin(phase*1.8)*2.3:0;
      const bob=walking?Math.abs(Math.sin(phase*1.8))*.9:Math.sin(phase)*.25;
      box(x-4,0,z-2+step,3.5,11,4,'navy');
      box(x+.5,0,z-2-step,3.5,11,4,'navy');
      box(x-5,10+bob,z-3,10,13,7,agent.material);
      box(x-7.5,12+bob,z-3-step,2.8,9,3,agent.material);
      box(x+4.8,12+bob,z-3+step,2.8,9,3,agent.material);
      box(x-7.5,10+bob,z-3-step,2.8,3,3,'skin');
      box(x+4.8,10+bob,z-3+step,2.8,3,3,'skin');
      box(x-3.5,23+bob,z-2.5,7,7,7,'skin');
      box(x-3.8,29+bob,z-2.8,7.6,2,7.6,'hair');
    }
  }
  ctx.clearRect(0, 0, width, height);
  const shade = ctx.createRadialGradient(width*.53,height*.48,0,width*.53,height*.48,width*.55);
  shade.addColorStop(0,'#304e67');
  shade.addColorStop(.65,'#15273c');
  shade.addColorStop(1,'#0b1425');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,width,height);

  ctx.save();
  ctx.shadowBlur = 34;
  ctx.shadowColor = '#0009';
  polygon([[-99,-9,-53],[99,-9,-53],[99,-9,61],[-99,-9,61]], '#121d2a');
  ctx.restore();
  box(-96,-7,-50,192,7,108,'slab');
  flush();
  for (let x = -92; x <= 84; x += 8) {
    const offset = (x + 92) % 16 ? 6 : 0;
    for (let z = -47 - offset; z < 55; z += 13) {
      const from = Math.max(z,-47);
      const to = Math.min(z + 12.5,55);
      if (to <= from) continue;
      const tone = ((x + 72) * 3 + (z + 48) * 7) % 11;
      polygon([[x,0,from],[x+7.6,0,from],[x+7.6,0,to],[x,0,to]], tone < 4 ? '#a07454' : tone < 8 ? '#ad815c' : '#b98961');
    }
  }

  // The rear wall is painted before the furniture, leaving the front open to the camera.
  for (let x = -96; x < 96; x += 12) {
    box(x,0,-49,12,10,3,'wall');
    box(x,10,-49,12,26,2,'glass', () => {
      const building = (x + 72) % 48;
      const roof = 16 + building * .35;
      const face = -46.98;
      polygon([[x+.7,10,face],[x+.7,roof,face],[x+7,roof,face],[x+7,10,face]], '#294365');
      polygon([[x+7,10,face],[x+7,roof-6,face],[x+11.8,roof-6,face],[x+11.8,10,face]], '#3d5b7c');
      for (let y = 12.5; y < roof-1; y += 3.5) {
        line([[x+2,y,face],[x+3.3,y,face]], '#e8be82', 1.4);
        line([[x+4.4,y,face],[x+5.6,y,face]], '#a6cfe9', 1.3);
      }
      line([[x+7.9,32,face],[x+11.5,29.5,face]], '#7da6c6', .8);
    });
    box(x,9,-47,1.3,29,1.4,'frame');
    box(x,36,-49,12,2,4,'frame');
  }
  flush();

  const liveAgent = mode === 'live' ? paper.agents.find(agent => agent.pending || agent.holding) : null;
  const symbol = mode === 'server' ? 'PETR4' : mode === 'live' ? (liveAgent?.pending?.code || liveAgent?.holding?.code || 'PETR4') :
    (pending?.code || holding?.code || ui('asset').value);
  box(-28,35,-49,56,19,3,'wall');
  box(-25,0,-46,50,4,7,'oak');
  screen(-23,37,-47,46,14,symbol,'PRISMA / B3',true);
  box(-24,52,-47,48,1.3,3,'light');
  plant(-88,26); plant(82,-35); plant(82,35);
  for(const agent of officeAgents) station(agent.x,agent.z,agent.short,agent.material,symbol);
  officeAgents.forEach(avatar);
  flush();
  if(officeMeeting){
    const [mx,my]=project([0,1,9]);ctx.save();ctx.strokeStyle='#e5bd75';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(mx,my,60*officeZoom,14*officeZoom,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  for(const agent of officeAgents){
    const m=officeMotion[agent.id];
    const [px,py]=project([m.x,34,m.z]);
    const corners=[[m.x-12,0,m.z-10],[m.x+12,0,m.z+10],[m.x-12,35,m.z-10],[m.x+12,35,m.z+10],[m.x+12,0,m.z-10],[m.x-12,0,m.z+10],[m.x+12,35,m.z-10],[m.x-12,35,m.z+10]].map(project);
    officeHitAreas[agent.id]={x:px,y:py,minX:Math.min(...corners.map(p=>p[0])),maxX:Math.max(...corners.map(p=>p[0])),minY:Math.min(...corners.map(p=>p[1])),maxY:Math.max(...corners.map(p=>p[1]))};
    const button=ui('office-hotspots').querySelector('[data-agent="'+agent.id+'"]');
    if(button){button.style.left=(px/width*100)+'%';button.style.top=(py/height*100)+'%';button.style.visibility=px<0||px>width||py<10||py>height?'hidden':'visible';button.dataset.animation=officeVisualTime<(officePulse[agent.id]||0)?'event':officeMeeting?'meeting':'idle';}
  }
}

const officeAgents=[
  {id:'trend',name:'Trader de Tendência',short:'TENDÊNCIA',material:'green',x:-66,z:18,role:'Operações simuladas e sinais de tendência'},
  {id:'filtered',name:'Trader Filtrado',short:'FILTRADO',material:'cyan',x:12,z:18,role:'Operações simuladas com critérios adicionais'},
  {id:'supervisor',name:'Supervisor',short:'SUPERVISOR',material:'gold',x:-22,z:-32,role:'Avaliação independente de risco e desempenho'},
  {id:'research',name:'Pesquisador de IA',short:'PESQUISADOR',material:'violet',x:-78,z:-32,role:'Treinamento e comparação dos modelos experimentais'},
  {id:'quant',name:'Estrategista Quantitativo',short:'ESTRATEGISTA',material:'navy',x:34,z:-32,role:'Investigação de estratégias e testes históricos'}
];
let officeSelection=null;
let officeHQ=null;
function officeHQFallback(reason){if(officeHQ){officeHQ.dispose();officeHQ=null;}ui('hq-host').querySelector('.agency-hq-canvas')?.remove();ui('room').style.display='block';ui('hq-status').textContent=reason+' · Visual clássico mantido.';}
async function initOfficeHQ(){try{const {createHQ}=await import('./hq3d.bundle.js');officeHQ=createHQ(ui('hq-host'),officeAgents,{select:selectOfficeAgent,rotate,zoom:delta=>{officeZoom=Math.max(.65,Math.min(1.65,officeZoom+delta));drawOffice();},fallback:reason=>{officeHQFallback(reason);drawOffice();}});ui('room').style.display='none';ui('hq-status').textContent='PRISMA HQ · motor tridimensional WebGL · personagens e monitores interativos';drawOffice();}catch(error){officeHQFallback('WebGL não disponível neste dispositivo ou módulo não carregado.');drawOffice();}}
const officeMotion=Object.fromEntries(officeAgents.map(a=>[a.id,{x:a.x+21.5,z:a.z+20.5,seated:true,targetSeated:true,path:[]}]));
let officeAnimating=true,officeMeeting=false,officeFollow=false,officeZoom=1,officeVisualTime=0,officeLastFrame=0;
let officeAuto=true,officeAutoConversation=null,officeAutoNext=4500,officeAutoCycle=0;const officeEventQueue=[];
let officeReplay=[],officeReplayActive=false,officeReplayIndex=0,officeReplayNext=0,officeReplayDay='',officeLastEvents=new Map(),officeBaselineReady=false;let officeTaskBaseline=false,officeTaskDay="",officeTaskSeen=new Map();
const officePulse={};
const reducedMotion=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reducedMotion)officeAnimating=false;
function officeBanner(title,message){ui('office-live-title').textContent=title;ui('office-live-event').textContent=message;}
function officeControlState(){
 ui('office-play').textContent=officeAnimating?'⏸ Pausar animação':'▶ Retomar animação';ui('office-play').setAttribute('aria-pressed',String(officeAnimating));
 ui('office-auto').textContent=officeAuto?'● Rotina automática ligada':'○ Rotina automática desligada';ui('office-auto').setAttribute('aria-pressed',String(officeAuto));
 ui('office-meeting').textContent=officeMeeting?'↩ Voltar às mesas':'◉ Reunião demonstrativa';ui('office-meeting').setAttribute('aria-pressed',String(officeMeeting));
 ui('office-replay-events').disabled=mode!=='server'||!officeReplay.length;ui('office-replay-events').textContent=officeReplayActive?'■ Parar reprodução':'▶ Reproduzir decisões';ui('office-replay-events').setAttribute('aria-pressed',String(officeReplayActive));
 ui('office-follow').disabled=!officeSelection;ui('office-follow').textContent=officeFollow?'◎ Visão geral':'◎ Seguir agente';ui('office-follow').setAttribute('aria-pressed',String(officeFollow));
}
function officeRoute(id,returning,destination){
 const a=officeAgents.find(a=>a.id===id),m=officeMotion[id],home={x:a.x+21.5,z:a.z+20.5};
 const lane=id==='trend'?-18:id==='filtered'?8:id==='supervisor'?-17:home.x;
 m.seated=false;m.targetSeated=returning;
 m.path=returning?[{x:lane,z:9},{x:lane,z:home.z},home]:[{x:lane,z:home.z},{x:lane,z:9},destination];
}
function officeAutoReturn(){if(!officeAutoConversation)return;for(const id of officeAutoConversation.ids)officeRoute(id,true);officeAutoConversation.stage='returning';}
function officeAutoStart(event){
 const pairs=[['research','quant'],['trend','supervisor'],['filtered','research'],['quant','supervisor'],['trend','filtered']];
 const ids=event?(event.pair||[event.id,event.id==='supervisor'?'research':'supervisor']):pairs[officeAutoCycle++%pairs.length];
 officeAutoConversation={ids,event,stage:'walking',until:0};
 ids.forEach((id,i)=>officeRoute(id,false,{x:i===0?-10:10,z:9}));
 const names=ids.map(id=>officeAgents.find(a=>a.id===id).name).join(' e ');
 officeBanner(event?(event.pair?'Encaminhamento registrado · ':'Encenação de registro real · ')+event.name:'Rotina visual automática · demonstrativa',event?event.stamp+' · '+event.message:' '+names+' se deslocam para uma breve interação ilustrativa.');
}
function officeAutoTick(){
 const a=officeAutoConversation;
 if(a){
  if(a.stage==='walking'&&a.ids.every(id=>!officeMotion[id].path.length)){a.stage='talking';a.until=officeVisualTime+5000;officeBanner(a.event?(a.event.pair?'Encaminhamento registrado · ':'Encenação de registro real · ')+a.event.name:'Interação automática · demonstrativa',a.event?a.event.message+(a.event.pair?' · tarefa registrada no servidor; representação visual.':' · representação visual, não comunicação real.'):'Os personagens conversam simbolicamente; nenhuma atividade operacional é inventada.');}
  if(a.stage==='talking'&&officeVisualTime>=a.until){officeAutoReturn();officeBanner('Retorno automático às mesas','Os personagens retornam ao trabalho visual; os processos do servidor continuam independentes.');}
  if(a.stage==='returning'&&a.ids.every(id=>officeMotion[id].seated)){officeAutoConversation=null;officeAutoNext=officeVisualTime+9000;officeBanner('Escritório · rotina autônoma','Aguardando novos registros ou próxima interação visual.');}
  return;
 }
 if(officeAuto&&!officeMeeting&&!officeReplayActive&&officeAgents.every(v=>officeMotion[v.id].seated)&&(officeEventQueue.length||(mode!=='server'&&officeVisualTime>=officeAutoNext)))officeAutoStart(officeEventQueue.shift()||null);
}
function officeSetMeeting(active){
 officeAutoConversation=null;officeAutoNext=officeVisualTime+10000;officeMeeting=active;officeReplayActive=false;officeAnimating=true;
 for(const [i,a] of officeAgents.entries()){
  const destination={x:-28+i*14,z:9};officeRoute(a.id,!active,destination);
 }
 officeBanner(active?'Reunião demonstrativa':'Retorno demonstrativo às estações',active?'Os cinco personagens caminham até a área de reunião. Esta cena não é uma reunião real dos agentes.':'Os personagens estão voltando às estações; nenhuma ordem é executada.');
 officeControlState();
}
function officeAdvance(dt){
 for(const a of officeAgents){
  const m=officeMotion[a.id];const target=m.path[0];if(!target)continue;
  const dx=target.x-m.x,dz=target.z-m.z,dist=Math.hypot(dx,dz),step=dt*.023;
  if(dist<=step){m.x=target.x;m.z=target.z;m.path.shift();if(!m.path.length)m.seated=m.targetSeated;}
  else{m.x+=dx/dist*step;m.z+=dz/dist*step;}
 }
 officeAutoTick();
 if(officeReplayActive&&officeVisualTime>=officeReplayNext){
  const entry=officeReplay[officeReplayIndex++];
  if(!entry){officeReplayActive=false;officeBanner('Reprodução encerrada','Todos os eventos disponíveis deste pregão foram exibidos.');officeControlState();}
  else{officePulse[entry.id]=officeVisualTime+2600;officeBanner('Reprodução de registro · '+entry.name,entry.stamp+' · '+entry.message);officeReplayNext=officeVisualTime+2700;}
 }
}
function officeFrame(ts){
 const visible=!document.hidden&&!agency.classList.contains('hidden')&&!agency.closest('#appView').classList.contains('hidden');
 if(!visible){officeLastFrame=ts;}
 else if(officeAnimating&&ts-officeLastFrame>=40){const dt=Math.min(100,Math.max(0,ts-officeLastFrame));officeLastFrame=ts;officeVisualTime+=dt;officeAdvance(dt);drawOffice();}
 else if(!officeAnimating)officeLastFrame=ts;
 if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(officeFrame);
}
function officeStartLoop(){if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(officeFrame);}
function officeIngestEvents(selected,journal,sup,research,quant,stamp){
 const items=journal.filter(e=>e.strategy==='trend'||e.strategy==='filtered').map(e=>({id:e.strategy,name:officeAgents.find(a=>a.id===e.strategy).name,stamp:stamp(e.quote_at),at:e.quote_at,message:e.message}));
 const onDay=t=>t&&new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Cuiaba',dateStyle:'short'}).format(new Date(t))===selected.day;
 if(sup?.length){const t=sup.map(r=>r.evaluated_at).sort().at(-1);items.push({id:'supervisor',name:'Supervisor',at:t,stamp:stamp(t),message:'Relatório de risco registrado.'});}
 if(onDay(research?.evaluated_at))items.push({id:'research',name:'Pesquisador de IA',at:research.evaluated_at,stamp:stamp(research.evaluated_at),message:'Relatório de pesquisa registrado: '+(research.report?.status==='evaluated'?'modelos avaliados':'coleta de dados')+'.'});
 if(onDay(quant?.evaluated_at))items.push({id:'quant',name:'Estrategista Quantitativo',at:quant.evaluated_at,stamp:stamp(quant.evaluated_at),message:'Relatório quantitativo registrado.'});
 const sorted=items.filter(e=>e.at).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 if(officeReplayDay!==selected.day){officeReplayActive=false;officeReplayIndex=0;officeLastEvents.clear();officeReplayDay=selected.day;officeEventQueue.length=0;officeBaselineReady=false;}
 if(!officeReplayActive)officeReplay=sorted;
 const latest=new Map();for(const item of sorted)latest.set(item.id,item);
 for(const item of latest.values()){
  const key=item.at+'|'+item.message,prev=officeLastEvents.get(item.id);
  if((prev?prev!==key&&Date.parse(item.at)>Date.parse(prev.split('|')[0]):officeBaselineReady)&&!officeMeeting&&!officeReplayActive){
   officePulse[item.id]=officeVisualTime+4500;officeEventQueue.push(item);if(officeEventQueue.length>6)officeEventQueue.shift();officeBanner('Novo registro · '+item.name,item.stamp+' · '+item.message);
  }
  officeLastEvents.set(item.id,key);
 }
 officeBaselineReady=true;
 officeControlState();
}
const officeHitAreas={};
let officeReports={};
let officeContext='Aguardando consulta ao servidor.';
function renderOfficeDetails(){
  for(const button of agency.querySelectorAll('[data-agent]')){
    const a=officeAgents.find(x=>x.id===button.dataset.agent);
    button.setAttribute('aria-pressed',String(button.dataset.agent===officeSelection));
    const state=mode==='server'?officeReports[a.id]?.status:null;
    button.dataset.officeState=['Ordem pendente','Posição aberta'].includes(state)?'position':['Avaliação registrada','Relatório registrado','Pesquisa registrada'].includes(state)?'recorded':'unknown';
    button.title=a.name+' · '+(state||'Sem registro neste modo');
    if(button.classList.contains('agency-agent-tile')){
      const status=button.querySelector('small');
      status.textContent=mode==='server'?(officeReports[a.id]?.status||'Aguardando dados'):'Dados do servidor em outro modo';
    }
  }
  const a=officeAgents.find(x=>x.id===officeSelection);
  ui('office-detail').hidden=!a;
  if(!a)return;
  const d=mode==='server'?officeReports[a.id]:null;
  ui('office-name').textContent=a.name;
  ui('office-meta').textContent=a.role+' · '+(mode==='server'?(d?.meta||officeContext):'Selecione Pregão no servidor para acompanhar registros reais.');
  showServerRows('office-events',d?.rows?.length?d.rows:[mode==='server'?'Nenhuma atividade registrada disponível nesta consulta.':'Este modo é uma simulação local ou replay; as estações representam os agentes do servidor.']);
}
function selectOfficeAgent(id){officeSelection=id;renderOfficeDetails();officeControlState();drawOffice();}
for(const [i,a] of officeAgents.entries()){
  const hot=document.createElement('button');hot.type='button';hot.className='agency-hotspot';hot.dataset.agent=a.id;hot.setAttribute('aria-label','Abrir '+a.name);
  const num=document.createElement('span');num.className='office-number';num.textContent=String(i+1);
  const short=document.createElement('span');short.className='office-short';short.textContent=a.short;
  hot.append(num,short);hot.addEventListener('click',()=>selectOfficeAgent(a.id));ui('office-hotspots').append(hot);
  const tile=document.createElement('button');tile.type='button';tile.className='agency-agent-tile';tile.dataset.agent=a.id;
  const name=document.createElement('strong');name.textContent=(i+1)+'. '+a.name;const status=document.createElement('small');status.textContent='Aguardando dados';
  tile.append(name,status);tile.addEventListener('click',()=>selectOfficeAgent(a.id));ui('office-agents').append(tile);
}
ui('office-close').addEventListener('click',()=>{officeSelection=null;officeFollow=false;renderOfficeDetails();officeControlState();drawOffice();});
ui('room').addEventListener('click',event=>{if(officeDragged)return;const canvas=ui('room'),r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const x=(event.clientX-r.left)*canvas.width/r.width,y=(event.clientY-r.top)*canvas.height/r.height;const choices=Object.entries(officeHitAreas).filter(([,b])=>x>=b.minX&&x<=b.maxX&&y>=b.minY&&y<=b.maxY).sort(([,a],[,b])=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y));if(choices.length)selectOfficeAgent(choices[0][0]);});
let camera = 38;
let officeDrag=null,officeDragged=false;
function rotate(delta) {
  camera = Math.max(12, Math.min(78, camera + delta));
  drawOffice();
}
const roomCanvas=ui('room');
roomCanvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;officeDrag={id:e.pointerId,x:e.clientX,last:e.clientX};officeDragged=false;roomCanvas.setPointerCapture?.(e.pointerId);});
roomCanvas.addEventListener('pointermove',e=>{if(!officeDrag||officeDrag.id!==e.pointerId)return;if(Math.abs(e.clientX-officeDrag.x)>5)officeDragged=true;if(officeDragged){rotate((e.clientX-officeDrag.last)*.22);officeDrag.last=e.clientX;}});
function stopOfficeDrag(){officeDrag=null;setTimeout(()=>{officeDragged=false;},100);}
roomCanvas.addEventListener('pointerup',stopOfficeDrag);roomCanvas.addEventListener('pointercancel',stopOfficeDrag);
ui('zoom-in').addEventListener('click',()=>{officeZoom=Math.min(1.65,officeZoom+.15);drawOffice();});
ui('zoom-out').addEventListener('click',()=>{officeZoom=Math.max(.65,officeZoom-.15);drawOffice();});
ui('camera-reset').addEventListener('click',()=>{officeZoom=1;camera=38;officeFollow=false;officeControlState();drawOffice();});
ui('office-play').addEventListener('click',()=>{officeAnimating=!officeAnimating;officeControlState();drawOffice();});
ui('office-auto').addEventListener('click',()=>{officeAuto=!officeAuto;if(!officeAuto&&officeAutoConversation)officeAutoReturn();if(officeAuto)officeAutoNext=officeVisualTime+500;officeControlState();});
ui('office-meeting').addEventListener('click',()=>officeSetMeeting(!officeMeeting));
ui('office-follow').addEventListener('click',()=>{if(!officeSelection)return;officeFollow=!officeFollow;officeZoom=officeFollow?1.4:1;officeControlState();drawOffice();});
ui('office-replay-events').addEventListener('click',()=>{if(officeReplayActive){officeReplayActive=false;officeBanner('Reprodução interrompida','Nenhuma operação foi enviada.');officeControlState();return;}if(!officeReplay.length)return;if(officeMeeting)officeSetMeeting(false);if(officeAutoConversation){officeAutoReturn();officeAutoConversation=null;}officeReplayActive=true;officeReplayIndex=0;officeReplayNext=officeVisualTime;officeAnimating=true;officeControlState();officeAdvance(0);drawOffice();});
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
const liveSymbols = ['PETR4', 'VALE3'];
const liveStrategies = [
  { label: 'Tendência', filtered: false },
  { label: 'Tendência com filtro', filtered: true },
];
const quoteEndpoint = 'https://brapi.dev/api/quote/' + liveSymbols.join(',');
const b3Clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23',
});
const quoteClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23',
});
const appView = agency.closest('#appView');

function newPaperAccount() {
  return { agents: liveStrategies.map(() => ({
    cash: initialCash, holding: null, pending: null, closed: 0, wins: 0, peak: initialCash, drawdown: 0,
  })), samples: {}, journal: [] };
}

let mode = 'server';
let paper = newPaperAccount();
let paperUser = '';
let liveQuotes = {};
let liveTimer = null;
let liveRequest = null;
let liveStatus = 'Pronto para consultar o mercado.';
let memoryWarning = false;

function paperKey(user) {
  return 'prisma-agencia-paper-v1:' + user;
}

function readPaper(user) {
  try {
    const raw = localStorage.getItem(paperKey(user));
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.agents?.length === liveStrategies.length && saved.samples && Array.isArray(saved.journal)) return saved;
    }
  } catch {
    memoryWarning = true;
  }
  return null;
}

function savePaper() {
  try {
    localStorage.setItem(paperKey(paperUser), JSON.stringify(paper));
  } catch {
    memoryWarning = true;
  }
}

function syncPaperAccount() {
  const next = appView.dataset.agencyUser || '';
  if (paperUser === next) return;
  pauseLive();
  paperUser = next;
  memoryWarning = false;
  paper = (next && readPaper(next)) || newPaperAccount();
  liveQuotes = {};
  liveStatus = 'Pronto para consultar o mercado.';
  renderLive();
}

function sessionInfo(timestamp) {
  const [day, time] = b3Clock.format(timestamp).split(' ');
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  return { day, regular: weekday > 0 && weekday < 6 && time >= '10:00:00' && time < '17:55:00' };
}

function quoteFrom(raw) {
  const time = Date.parse(raw.regularMarketTime);
  const price = Math.round(Number(raw.regularMarketPrice) * 100);
  if (!liveSymbols.includes(raw.symbol) || raw.currency !== 'BRL' || !Number.isFinite(time) ||
    !Number.isSafeInteger(price) || price <= 0) return null;
  return { code: raw.symbol, time, price, open: Math.round(Number(raw.regularMarketOpen) * 100) || 0 };
}

function usableQuote(quote, now) {
  const market = sessionInfo(now);
  const sample = sessionInfo(quote.time);
  return market.regular && sample.regular && sample.day === market.day &&
    quote.time <= now && now - quote.time <= 25 * 60 * 1000;
}

function paperLog(index, quote, text) {
  paper.journal.unshift({ time: quote.time, text: liveStrategies[index].label + ' · ' + text });
  paper.journal.length = Math.min(paper.journal.length, 150);
}

function estimatedFill(price, buying) {
  return buying ? Math.ceil(price * 1.0005) : Math.floor(price * .9995);
}

function runPaperOrder(agent, index, quote) {
  const order = agent.pending;
  if (!order || order.code !== quote.code || quote.time <= order.time) return;
  agent.pending = null;
  const buying = order.side === 'Compra';
  if (buying && (sessionInfo(quote.time).day !== sessionInfo(order.time).day ||
    quote.time - order.time > 15 * 60 * 1000 || quote.price > order.signal * 1.005)) {
    paperLog(index, quote, 'Entrada descartada: sinal vencido ou preço subiu fora do limite.');
    return;
  }
  const qty = buying ? 100 : agent.holding.qty;
  const price = estimatedFill(quote.price, buying);
  const gross = price * qty;
  const charge = fee(gross);
  const cost = gross + charge;
  if (buying && cost > agent.cash * .70) {
    paperLog(index, quote, 'Compra bloqueada pelo limite de exposição.');
    return;
  }
  const net = buying ? 0 : gross - charge - agent.holding.cost;
  if (buying) {
    agent.cash -= cost;
    agent.holding = { code: quote.code, qty, cost };
  } else {
    agent.cash += gross - charge;
    agent.holding = null;
    agent.closed += 1;
    if (net > 0) agent.wins += 1;
  }
  paperLog(index, quote, order.side + ' simulada de ' + qty + ' ' + quote.code +
    ' a ' + money(price) + (buying ? '.' : ' · Resultado líquido ' + money(net) + '.'));
}

function paperValue(agent) {
  if (!agent.holding) return agent.cash;
  const { code, qty, cost } = agent.holding;
  const mark = paper.samples[code]?.at(-1)?.price;
  return agent.cash + (mark ? qty * mark : cost);
}

function queueLive(agent, index, quote, side, reason) {
  agent.pending = { code: quote.code, side, time: quote.time, signal: quote.price };
  paperLog(index, quote, side + ' proposta em ' + quote.code + '. ' + reason + ' Aguarda uma cotação posterior.');
}

function processLiveQuotes(quotes, now) {
  const updates = quotes.filter(quote => usableQuote(quote, now) &&
    quote.time > (paper.samples[quote.code]?.at(-1)?.time || 0));
  if (!updates.length) return false;
  const decisions = updates.map(quote => {
    const today = sessionInfo(quote.time).day;
    const samples = [...(paper.samples[quote.code] || []), quote]
      .filter(sample => sessionInfo(sample.time).day === today).slice(-8);
    paper.samples[quote.code] = samples;
    if (samples.length < 3) return { quote, momentum: null };
    const [first, middle] = samples.slice(-3);
    return { quote, momentum: quote.price / first.price - 1, rising: middle.price > first.price && quote.price > middle.price };
  });

  for (const [index, strategy] of liveStrategies.entries()) {
    const agent = paper.agents[index];
    for (const quote of updates) runPaperOrder(agent, index, quote);
    const equity = paperValue(agent);
    agent.peak = Math.max(agent.peak, equity);
    agent.drawdown = Math.max(agent.drawdown, agent.peak - equity);
    if (agent.pending) continue;

    if (agent.holding) {
      const signal = decisions.find(({quote}) => quote.code === agent.holding.code);
      if (!signal) continue;
      const { quote, momentum } = signal;
      const mark = estimatedFill(quote.price, false) * agent.holding.qty;
      const change = (mark - fee(mark)) / agent.holding.cost - 1;
      if (change <= -.03 || change >= .06 || (momentum !== null && momentum <= 0)) {
        queueLive(agent, index, quote, 'Venda', 'Retorno estimado de ' + percent(change) +
          '. Critério de saída por retorno ou reversão de tendência atingido.');
      }
      continue;
    }

    const signal = decisions.filter(({quote, momentum, rising}) =>
      momentum !== null && momentum >= .005 &&
      (!strategy.filtered || (rising && quote.open > 0 && quote.price > quote.open)))
      .sort((a,b) => b.momentum - a.momentum)[0];
    if (signal) {
      queueLive(agent, index, signal.quote, 'Compra', 'Alta de ' + percent(signal.momentum) +
        ' nas três últimas amostras' + (strategy.filtered ? ', com altas consecutivas e preço acima da abertura.' : '.'));
    }
  }
  return true;
}

function renderLive() {
  const now = Date.now();
  ui('live-status').textContent = liveStatus + (memoryWarning ? ' Armazenamento local indisponível.' : '');
  ui('live-toggle').textContent = liveTimer ? 'Pausar agentes' : 'Iniciar agentes';
  ui('live-quotes').replaceChildren(...liveSymbols.map(code => {
    const row = document.createElement('div');
    row.className = 'entry';
    const quote = liveQuotes[code];
    row.textContent = quote ? code + ' · ' + money(quote.price) + ' · ' + quoteClock.format(quote.time) +
      (usableQuote(quote, now) ? '' : ' · fora da janela de execução') : code + ' · Aguardando cotação';
    return row;
  }));
  ui('live-agents').replaceChildren(...liveStrategies.map(({label}, index) => {
    const item = document.createElement('div');
    item.className = 'entry';
    const text = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = label;
    const equity = document.createElement('small');
    const agent = paper.agents[index];
    equity.textContent = 'Patrimônio ' + money(paperValue(agent)) + ' · Resultado ' +
      money(paperValue(agent) - initialCash) + ' · Maior queda ' + money(agent.drawdown);
    const trades = document.createElement('small');
    trades.textContent = agent.closed + ' encerradas · ' + agent.wins + ' com lucro · ' +
      (agent.pending ? agent.pending.side + ' pendente em ' + agent.pending.code : agent.holding ?
        'Posição em ' + agent.holding.code : 'Sem posição');
    text.append(title, equity, trades);
    item.append(text);
    return item;
  }));
  ui('live-journal').replaceChildren(...(paper.journal.length ? paper.journal.map(({time,text}) =>
    quoteClock.format(time) + ' · ' + text) : ['Nenhuma ordem registrada.']).map(text => {
    const row = document.createElement('li');
    row.textContent = text;
    return row;
  }));
  if (mode === 'live') {
    ui('status').textContent = liveTimer ? 'Agentes acompanhando o mercado' : 'Operação simulada pausada';
    ui('risk').textContent = sessionInfo(now).regular ? 'Verificando horário e idade da cotação' : 'Fora da sessão regular';
    ui('day').textContent = 'B3 · Horário de Brasília';
    drawOffice();
  }
}

async function fetchLive() {
  if (!paperUser || mode !== 'live' || liveRequest || appView.classList.contains('hidden')) return;
  const user = paperUser;
  const request = new AbortController();
  liveRequest = request;
  const timeout = setTimeout(() => request.abort(), 10000);
  try {
    const response = await fetch(quoteEndpoint, { signal: request.signal, cache: 'no-store' });
    if (!response.ok) throw Error('Cotação indisponível');
    const payload = await response.json();
    const quotes = (payload.results || []).map(quoteFrom).filter(Boolean);
    if (new Set(quotes.map(quote => quote.code)).size !== liveSymbols.length) throw Error('Resposta incompleta');
    if (request.signal.aborted || user !== paperUser || mode !== 'live') return;
    liveQuotes = Object.fromEntries(quotes.map(quote => [quote.code, quote]));
    const now = Date.now();
    if (liveTimer) {
      const update = () => {
        if (request.signal.aborted || user !== paperUser || !liveTimer) return;
        paper = readPaper(user) || paper;
        if (processLiveQuotes(quotes, now)) savePaper();
      };
      if (navigator.locks) await navigator.locks.request(paperKey(user), update);
      else update();
    }
    if (request.signal.aborted || user !== paperUser) return;
    liveStatus = !sessionInfo(now).regular ? 'Fora da sessão regular. Últimas cotações disponíveis abaixo.' :
      quotes.some(quote => usableQuote(quote, now)) ? 'Fonte conectada. Aguarda atualizações inéditas da cotação.' :
      'Cotação atrasada ou sem atualização desta sessão. Ordens em espera.';
  } catch {
    if (liveRequest === request && user === paperUser && mode === 'live') {
      liveStatus = 'Fonte de cotações indisponível. Nenhuma operação nesta consulta.';
    }
  } finally {
    clearTimeout(timeout);
    if (liveRequest === request) {
      liveRequest = null;
      renderLive();
    }
  }
}

function pauseLive() {
  clearInterval(liveTimer);
  liveTimer = null;
  liveRequest?.abort();
  liveRequest = null;
}

function switchAgencyMode(next) {
  stop();
  pauseLive();
  clearInterval(serverRefreshId);
  mode = next;
  if(next!=='server'){officeReplayActive=false;officeBanner('Escritório · animação ilustrativa','Este modo não reproduz eventos do servidor.');}
  renderOfficeDetails();officeControlState();
  ui('server').hidden = next !== 'server';
  ui('mode-server').setAttribute('aria-pressed', String(next === 'server'));
  ui('live').hidden = next !== 'live';
  ui('replay').hidden = next !== 'replay';
  ui('mode-live').setAttribute('aria-pressed', String(next === 'live'));
  ui('mode-replay').setAttribute('aria-pressed', String(next === 'replay'));
  ui('subtitle').textContent = next === 'replay' ? 'Replay da B3 · 3 a 21 de novembro de 2025 · Saldo fictício' :
    'Mercado atual da B3 · Dinheiro fictício';
  if (next === 'live') {
    renderLive();
    if (!agency.classList.contains('hidden')) fetchLive();
  } else if (next === 'replay') render();
  else {
    ui('status').textContent = 'Acompanhamento no servidor';
    ui('risk').textContent = 'Execução fictícia';
    ui('day').textContent = 'B3 · Horário de Brasília';
    drawOffice();
    refreshServerDesk();
    serverRefreshId = setInterval(refreshServerDesk, 20_000);
  }
}

ui('mode-live').addEventListener('click', () => switchAgencyMode('live'));
ui('mode-replay').addEventListener('click', () => switchAgencyMode('replay'));
ui('live-refresh').addEventListener('click', fetchLive);
ui('live-toggle').addEventListener('click', () => {
  if (liveTimer) pauseLive();
  else if (paperUser) {
    liveTimer = setInterval(fetchLive, 60000);
    fetchLive();
  }
  renderLive();
});
new MutationObserver(syncPaperAccount).observe(appView, { attributes: true, attributeFilter: ['data-agency-user'] });
new MutationObserver(() => {
  if (mode === 'live' && !agency.classList.contains('hidden')) fetchLive();
}).observe(agency, { attributes: true, attributeFilter: ['class'] });
let serverDay = '';
let serverRequest = false;
let serverRefreshId = 0;
const serverDayFormat = new Intl.DateTimeFormat('pt-BR', {timeZone: 'UTC', dateStyle: 'short'});

function showServerRows(target, texts) {
  ui(target).replaceChildren(...texts.map(text => {
    const node = document.createElement('li');
    node.textContent = text;
    return node;
  }));
}

async function refreshServerDesk() {
  const client = appView.agencyClient;
  if (!client || mode !== 'server' || serverRequest || agency.classList.contains('hidden') ||
      appView.classList.contains('hidden')) return;
  serverRequest = true;
  try {
    const {data: sessions, error} = await client.from('prisma_agencia_pregoes')
      .select('day,started_at,last_quote_at,finished_at,samples').order('day', {ascending:false}).limit(30);
    if (error) throw error;
    if (mode !== 'server' || appView.classList.contains('hidden')) return;
    const selector = ui('server-day');
    if (!sessions.length) {
      ui('server-status').textContent = 'Servidor programado. O primeiro relatório aparece quando chegar uma cotação válida durante o pregão.';
      ui('status').textContent = 'Aguardando o primeiro pregão no servidor';
      ui('risk').textContent = 'Execução fictícia';
      ui('day').textContent = 'Sessão regular da B3 · Brasília';
      ui('server-coverage').textContent = 'PETR4 e VALE3 · R$ 10.000 fictícios por agente a cada sessão';
      selector.disabled = true;
      showServerRows('server-agents', ['Tendência · Aguardando pregão', 'Tendência com filtro · Aguardando pregão']);
      showServerRows('server-journal', ['Nenhuma decisão registrada.']);
      showServerRows('server-supervisor', ['Aguardando o primeiro relatório.']);
      showServerRows('server-ml', ['Aguardando coleta.']);
      showServerRows('server-research', ['Aguardando relatório.']);
      showServerRows('server-universe', ['Aguardando primeiro relatório de mercado.']);
      showServerRows('server-indicators', ['Aguardando dados.']);
      showServerRows('server-history', ['Aguardando importação.']);
      showServerRows('server-daily-indicators', ['Aguardando dados.']);
      showServerRows('server-backtest', ['Aguardando experimento.']);
      showServerRows('server-quant', ['Aguardando relatório.']);
      showServerRows('server-tasks',['Aguardando tarefas do servidor.']);
      officeReports={};officeReplay=[];officeReplayActive=false;officeContext='Nenhum pregão registrado.';renderOfficeDetails();officeControlState();
      return;
    }
    selector.disabled = false;
    const selected = sessions.find(session => session.day === serverDay) || sessions[0];
    selector.replaceChildren(...sessions.map(session =>
      new Option(serverDayFormat.format(new Date(session.day + 'T12:00:00Z')), session.day)));
    selector.value = selected.day;

    const [agents, journal, supervisor, ml, research, universe, quality, indicators, history, dailyIndicators, backtest, quant, tasks] = await Promise.all([
      client.from('prisma_agencia_agentes').select('strategy,equity,drawdown,closed,wins,position_code,pending_side, pending_code')
        .eq('day', selected.day).order('strategy', {ascending:false}),
      client.from('prisma_agencia_diario').select('strategy,quote_at,message')
        .eq('day', selected.day).order('id', {ascending:false}).limit(150),
      client.from('prisma_agencia_supervisor').select('strategy,evaluated_at,daily_marked_pnl,daily_drawdown,historical_sessions,historical_pnl,historical_trades,historical_wins,v3_trades,v3_gain,v3_loss,profit_factor,alerts,recommendation,open_position').eq('day',selected.day).order('strategy',{ascending:false}),
      client.from('prisma_agencia_ml').select('*').eq('day',selected.day).maybeSingle(),
      client.from('prisma_agencia_pesquisa').select('day,evaluated_at,report').lte('day',selected.day).order('day',{ascending:false}).limit(1).maybeSingle(),
      client.from('prisma_agencia_universo').select('*').order('code'),
      client.from('prisma_agencia_qualidade').select('*').eq('day',selected.day),
      client.from('prisma_agencia_indicadores').select('*').eq('day',selected.day).order('bar_end',{ascending:false}).limit(200),
      client.from('prisma_agencia_historico_status').select('*').order('code'),
      client.from('prisma_agencia_indicadores_diarios').select('*').order('day',{ascending:false}).limit(100),
      client.from('prisma_agencia_backtest_diario').select('dataset,report').order('evaluated_at',{ascending:false}).limit(1).maybeSingle(),
      client.from('prisma_agencia_estrategista').select('run_day,evaluated_at,report').order('evaluated_at',{ascending:false}).limit(1).maybeSingle(),
      client.from('prisma_agencia_tarefas').select('id,day,sender,recipient,title,status,updated_at,evidence').eq('day',selected.day).order('updated_at',{ascending:false}).limit(50),
    ]);
    if (agents.error || journal.error) throw agents.error || journal.error;
    if (mode !== 'server' || appView.classList.contains('hidden')) return;
    const label = strategy => strategy === 'trend' ? 'Tendência' : 'Tendência com filtro';
    ui('server-status').textContent = selected.finished_at ? 'Relatório de fechamento' : 'Pregão acompanhado pelo servidor';
    const start = Date.parse(selected.started_at);
    const last = Date.parse(selected.last_quote_at);
    const [startDay] = b3Clock.format(start).split(' ');
    const opening = Date.parse(startDay + 'T10:00:00-03:00');
    const closing = Date.parse(startDay + 'T17:55:00-03:00');
    const coverage = start - opening > 25 * 60_000 ||
      (selected.finished_at && closing - last > 25 * 60_000) ? ' · Cobertura parcial' : '';
    ui('server-coverage').textContent = selected.samples + ' cotações inéditas · Primeira observação ' +
      quoteClock.format(start) + ' · Última cotação ' + quoteClock.format(last) + coverage;
    ui('status').textContent = selected.finished_at ? 'Sessão encerrada' : 'Agentes acompanhando o mercado';
    ui('risk').textContent = 'PETR4 e VALE3 · Dinheiro fictício';
    ui('day').textContent = selector.selectedOptions[0]?.textContent || selected.day;
    showServerRows('server-agents', agents.data.map(agent => {
      const position = agent.position_code ? ' · Posição aberta em ' + agent.position_code +
        (selected.finished_at ? ' marcada pela última cotação' : '') : '';
      const pending = agent.pending_side && !selected.finished_at ? ' · ' + agent.pending_side +
        ' pendente em ' + agent.pending_code : '';
      return label(agent.strategy) + ' · Resultado ' + money(agent.equity - initialCash) +
        ' · Maior queda ' + money(agent.drawdown) + ' · ' + agent.closed + ' encerradas, ' +
        agent.wins + ' com lucro' + position + pending;
    }));
    showServerRows('server-supervisor', supervisor.error ? ['Relatório indisponível; os agentes continuam independentes.'] : !supervisor.data?.length ? ['Aguardando avaliação.'] : supervisor.data.flatMap(report => {
      const rate = report.historical_trades ? (100 * report.historical_wins / report.historical_trades).toFixed(1) + '%' : 'sem operações';
      const factor = report.profit_factor == null ? (report.v3_gain > 0 ? 'sem perdas observadas' : 'indisponível') : Number(report.profit_factor).toFixed(2);
      return [label(report.strategy) + ' · ' + report.recommendation,
        'Resultado diário estimado: ' + money(report.daily_marked_pnl) + (report.open_position ? ' (inclui posição aberta)' : '') + ' · Maior queda: ' + money(report.daily_drawdown),
        'Histórico: ' + money(report.historical_pnl) + ' · ' + report.historical_sessions + ' pregões · ' + report.historical_trades + ' operações · Acertos: ' + rate,
        'V3: ' + report.v3_trades + ' operações · Fator de lucro: ' + factor + ' · Avaliado às ' + quoteClock.format(Date.parse(report.evaluated_at)),
        ...(report.alerts || []).map(alert => 'Atenção: ' + alert)];
    }));
    const model = ml.data;
    showServerRows('server-ml', ml.error ? ['Laboratório indisponível.'] : !model ? ['Sem relatório para este pregão.'] : [
      model.model_status === 'collecting' ? 'Coletando dados: ainda não há modelo treinado.' : model.model_status === 'shadow_validated' ? 'Modelo experimental superou a referência nesta validação; sem autorização para operar.' : 'Modelo experimental não superou a referência.',
      model.samples + ' amostras · ' + model.labeled + ' rotuladas · ' + model.expired + ' expiradas',
      'Treino: ' + model.training_samples + ' · Validação: ' + model.validation_samples,
      ...(model.brier == null ? [] : ['Brier: ' + Number(model.brier).toFixed(4) + ' · Referência: ' + Number(model.baseline_brier).toFixed(4) + ' · Acurácia: ' + (100*model.accuracy).toFixed(1) + '%']),
      ...(model.latest_predictions || []).map(p => p.code + ' · ' + (p.probability == null ? 'Amostra sem previsão' : 'Probabilidade experimental: ' + (100*p.probability).toFixed(1) + '%') + ' · ' + (p.status === 'labeled' ? 'rótulo registrado' : p.status === 'expired' ? 'dados insuficientes' : 'aguardando desfecho'))
    ]);
    const lab = research.data?.report;
    showServerRows('server-research', research.error ? ['Relatório indisponível.'] : !lab ? ['Aguardando primeira avaliação.'] : [
      'Relatório de ' + research.data.day + ' · ' + lab.samples + ' amostras rotuladas · ' + lab.days + ' pregões',
      lab.status === 'evaluated' ? 'Candidato escolhido na validação: ' + lab.winner + ' (sem promoção automática)' : 'Coletando dados · mínimo de 12 pregões e amostras suficientes em cada partição.',
      ...(lab.status === 'evaluated' ? ['Treino: ' + lab.train_n + ' · Validação: ' + lab.validation_n + ' · Teste: ' + lab.test_n,
        ...lab.models.map(m => m.name + ' · Brier de teste: ' + Number(m.test.brier).toFixed(4) + ' · AUC: ' + Number(m.test.auc).toFixed(3) + ' · Acerto: ' + (100*m.test.accuracy).toFixed(1) + '% · P&L hipotético: ' + money(m.test.net_pnl_cents))] : [])
    ]);
    const qualityMap = new Map((quality.data || []).map(q=>[q.code,q]));
    const qualityLabels = {awaiting_data:'Aguardando dados',observed:'Cotações recebidas',partial:'Cobertura parcial',stale:'Cotação atrasada',feed_error:'Falha na fonte',closed:'Pregão fechado'};
    showServerRows('server-universe', universe.error ? ['Catálogo indisponível.'] : (universe.data || []).map(asset=>{
      const q=qualityMap.get(asset.code);
      return asset.code + ' · ' + asset.name + ' · ' + asset.sector + ' · ' +
        (asset.paper_trading_enabled ? 'Operação simulada' : asset.research_enabled ? 'Pesquisa' : 'Aguardando acesso') +
        (q ? ' · ' + (qualityLabels[q.status] || q.status) + ' · ' + q.samples + ' amostras · ' + q.missing_volume + ' sem volume' +
          (q.latest_quote ? ' · Última cotação ' + quoteClock.format(Date.parse(q.latest_quote)) : '') +
          (q.largest_gap_minutes != null ? ' · Maior intervalo ' + Number(q.largest_gap_minutes).toFixed(1) + ' min' : '') : '');
    }));
    const latestIndicators = new Map();
    for(const r of (indicators.data || [])) if(!latestIndicators.has(r.code)) latestIndicators.set(r.code,r);
    const fmt=(v, digits=2)=>v==null?'—':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:digits});
    showServerRows('server-indicators', indicators.error ? ['Indicadores indisponíveis.'] : !latestIndicators.size ? ['Aguardando intervalos válidos de 5 minutos.'] : [...latestIndicators.values()].map(r=>
      r.code+' · '+quoteClock.format(Date.parse(r.bar_end))+' · RSI '+fmt(r.rsi14)+' · SMA20 '+fmt(r.sma20)+' · MACD '+fmt(r.macd,4)+' / sinal '+fmt(r.macd_signal,4)+' · Bollinger '+fmt(r.bollinger_lower)+'–'+fmt(r.bollinger_upper)+' · ATR observado '+fmt(r.atr14_observed,4)+' · VWAP aproximado '+fmt(r.vwap_proxy,4)+' · '+(r.quality==='warming_up'?'Aquecimento':r.quality==='partial_volume'?'Volume parcial':'Observado')));
    showServerRows('server-history', history.error ? ['Cobertura histórica indisponível.'] : !(history.data || []).length ? ['Aguardando importação.'] : history.data.map(r=>r.code+' · '+r.records+' registros'+(r.first_day?' · '+r.first_day+' a '+r.last_day:' · aguardando arquivo autorizado')));
    const latestDaily = new Map();
    for(const r of (dailyIndicators.data || [])) if(!latestDaily.has(r.code)) latestDaily.set(r.code,r);
    showServerRows('server-daily-indicators', dailyIndicators.error ? ['Indicadores diários indisponíveis.'] : !latestDaily.size ? ['Aguardando histórico.'] : [...latestDaily.values()].map(r=>r.code+' · '+r.day+' · RSI '+fmt(r.rsi14)+' · SMA20 '+fmt(r.sma20)+' · MACD '+fmt(r.macd,4)+' · ATR '+fmt(r.atr14,4)));
    const daily=backtest.data?.report;
    showServerRows('server-backtest', backtest.error ? ['Relatório indisponível.'] : !daily ? ['Aguardando avaliação histórica.'] : [
      backtest.data.dataset+' · '+daily.records+' registros · estratégia diária SMA20 (100 ações, custos estimados)',
      ...daily.trend.results.map(r=>r.code+' · '+r.trades+' operações · '+r.wins+' ganhos · P&L hipotético '+money(r.net_pnl_cents)),
      'Machine Learning diário: '+daily.ml.samples+' amostras · '+daily.ml.test_n+' no teste separado',
      ...daily.ml.models.map(m=>m.name+' · Brier '+fmt(m.test.brier,4)+' · Acerto '+fmt(m.test.accuracy*100,1)+'% · P&L hipotético '+money(m.test.net_pnl_cents)),
      'Referência constante · Brier '+fmt(daily.ml.baseline.test.brier,4)+' · sem promoção automática.'
    ]);
    if(lab?.technical_experiment){
      const e=lab.technical_experiment;
      const extra=e.augmented?.status==='evaluated' ? e.augmented.models.map(m=>m.name+' com indicadores · Brier de teste '+fmt(m.test.brier,4)+' · P&L hipotético '+money(m.test.net_pnl_cents)) : ['Experimento com indicadores: aguardando amostras pareadas.'];
      for(const value of ['Amostras pareadas: '+e.samples,...extra]) {const li=document.createElement('li');li.textContent=value;ui('server-research').append(li);}
    }
    const qr=quant.data?.report;
    const strategyRows=qr?.strategies || [];
    const ordered=[...strategyRows].sort((a,b)=>(Number(b.periods?.validation?.return_pct)||0)-(Number(a.periods?.validation?.return_pct)||0));
    showServerRows('server-quant',quant.error?['Relatório indisponível.']:!qr?['Aguardando primeira avaliação.']:[
      'Última avaliação: '+quant.data.run_day+' · '+qr.records+' registros · '+qr.assets+' ativos · dados até '+qr.last_day,
      'Hipóteses: '+strategyRows.filter(s=>s.verdict!=='benchmark').length+' · Candidatas: '+strategyRows.filter(s=>s.verdict==='candidate_for_forward_research').length+' · Referência incluída',
      ...ordered.map(s=>s.name+' · '+(s.verdict==='benchmark'?'Referência':s.verdict==='rejected'?'Reprovada':'Candidata à pesquisa prospectiva')+
        ' · 2025 '+fmt(s.periods?.validation?.return_pct)+'% · diagnóstico 2026 '+fmt(s.periods?.diagnostic?.return_pct)+'% · estresse '+fmt(s.periods?.diagnostic?.stress_pct)+'% · drawdown '+fmt(s.periods?.diagnostic?.drawdown_pct)+'%'+
        (s.periods?.forward?' · Prospective '+fmt(s.periods.forward.return_pct)+'%':' · Sem dados prospectivos')),
      'Rotina semanal · nenhuma estratégia pode operar automaticamente.'
    ]);
    const clockFmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Cuiaba',dateStyle:'short',timeStyle:'medium'});
    const stamp=v=>v?clockFmt.format(new Date(v)):'não registrado';
    const lastAge=Date.now()-last;
    const sessionState=selected.finished_at?'Sessão encerrada':lastAge>25*60_000?'Cotação desatualizada':'Sessão acompanhada';
    officeReports={};officeContext='Pregão '+selected.day+' · horários de Mato Grosso';
    for(const a of agents.data){
      const entries=journal.data.filter(e=>e.strategy===a.strategy).slice(0,8);
      officeReports[a.strategy]={status:selected.finished_at?'Pregão encerrado':a.pending_side?'Ordem pendente':a.position_code?'Posição aberta':lastAge>25*60_000?'Cotação desatualizada':'Sem posição aberta',
        meta:sessionState+' · '+selected.day+' · última cotação '+stamp(selected.last_quote_at),
        rows:['Patrimônio fictício: '+money(a.equity),'Resultado estimado: '+money(a.equity-initialCash)+' · '+a.closed+' operações fechadas · '+a.wins+' vencedoras','Maior queda: '+money(a.drawdown),
          'Posição: '+(a.position_code||'nenhuma')+' · Ordem: '+(a.pending_side?(a.pending_side+' '+a.pending_code):'nenhuma'),
          ...entries.map(e=>stamp(e.quote_at)+' · '+e.message)]};
    }
    const sup=supervisor.data||[];
    if(!supervisor.error&&sup.length)officeReports.supervisor={status:'Avaliação registrada',meta:'Pregão '+selected.day+' · última avaliação '+stamp(sup.map(r=>r.evaluated_at).sort().at(-1)),rows:sup.flatMap(r=>[label(r.strategy)+' · '+r.recommendation,'Resultado estimado '+money(r.daily_marked_pnl)+' · Histórico '+money(r.historical_pnl),...(r.alerts||[])])};
    else officeReports.supervisor={status:'Sem relatório',meta:officeContext,rows:['Nenhuma avaliação disponível para este pregão.']};
    if(!research.error&&lab)officeReports.research={status:lab.status==='evaluated'?'Pesquisa registrada':'Aguardando amostras',meta:'Último relatório '+stamp(research.data.evaluated_at)+' · rotina após o pregão, por volta das 19h',rows:[
      'Amostras rotuladas: '+lab.samples+' · Pregões: '+lab.days,lab.status==='evaluated'?'Candidato de avaliação: '+lab.winner+' (sem promoção)':'Coletando dados; ainda sem treinamento conclusivo.',
      ...(lab.models||[]).map(m=>m.name+' · Brier de teste '+fmt(m.test?.brier,4)+' · acerto '+fmt(m.test?.accuracy==null?null:m.test.accuracy*100,1)+'%'),
      ...(model?['Laboratório intradiário: '+model.samples+' amostras · '+model.labeled+' rotuladas · '+(model.model_status==='collecting'?'coletando':model.model_status)]:[]),
      ...(daily?.ml?['Experimento diário separado: '+daily.ml.samples+' amostras · '+daily.ml.test_n+' de teste histórico']:[])]};
    else officeReports.research={status:'Sem relatório',meta:'Rotina após o pregão; não há confirmação de execução neste momento.',rows:['Aguardando relatório do Pesquisador.']};
    if(!quant.error&&qr)officeReports.quant={status:'Relatório registrado',meta:'Última avaliação '+stamp(quant.data.evaluated_at)+' · rotina aos sábados, 18h',
      rows:['Dados até '+qr.last_day+' · '+qr.records+' registros · '+qr.assets+' ativos','Hipóteses: '+strategyRows.filter(s=>s.verdict!=='benchmark').length+' · Candidatas: '+strategyRows.filter(s=>s.verdict==='candidate_for_forward_research').length,
      ...ordered.filter(s=>s.verdict!=='benchmark').slice(0,6).map(s=>s.name+' · '+(s.verdict==='rejected'?'reprovada':'candidata à pesquisa')+' · validação '+fmt(s.periods?.validation?.return_pct)+'%'),
      'Nenhuma estratégia é promovida automaticamente.']};
    else officeReports.quant={status:'Sem relatório',meta:'Rotina semanal; não há confirmação de execução neste momento.',rows:['Aguardando avaliação quantitativa.']};
    const taskNames={supervisor:'Supervisor',research:'Pesquisador de IA',quant:'Estrategista Quantitativo',trend:'Tendência',filtered:'Tendência com filtro'};
    const taskStatus={pending:'Na fila',running:'Em execução registrada',completed:'Concluída',blocked:'Bloqueada por evidência insuficiente',failed:'Falha registrada'};
    const taskRows=tasks?.data||[];
    const taskMetrics=t=>Array.isArray(t.evidence?.metrics)?t.evidence.metrics.map(m=>m.name+' · '+m.signals+' sinais · '+m.wins+' ganhos · resultado hipotético '+money(Number(m.pnl_cents))).join(' | '):'';
    const taskText=t=>taskNames[t.sender]+' → '+taskNames[t.recipient]+' · '+t.title+' · '+(taskStatus[t.status]||t.status)+' · '+stamp(t.updated_at)+(t.evidence?.reason?' · '+t.evidence.reason:'')+(t.evidence?.decision?' · '+t.evidence.decision:'')+(taskMetrics(t)?' · '+taskMetrics(t):'');
    showServerRows('server-tasks',tasks?.error?['Coordenação indisponível.']:taskRows.length?taskRows.map(taskText):['Nenhuma tarefa registrada para o pregão selecionado.']);
    if(officeTaskDay!==selected.day){officeTaskDay=selected.day;officeTaskBaseline=false;officeTaskSeen.clear();}
    if(!tasks?.error){
      for(const t of [...taskRows].reverse()){
        const key=t.status+'|'+t.updated_at;
        if(officeTaskBaseline&&officeTaskSeen.get(t.id)!==key&&t.sender!==t.recipient){
          officeEventQueue.push({id:t.sender,pair:[t.sender,t.recipient],name:taskNames[t.sender]+' → '+taskNames[t.recipient],stamp:stamp(t.updated_at),message:t.title+' · '+(taskStatus[t.status]||t.status)});
          if(officeEventQueue.length>6)officeEventQueue.shift();
        }
        officeTaskSeen.set(t.id,key);
        for(const id of [t.sender,t.recipient])if(officeReports[id])officeReports[id].rows.push('Tarefa HQ: '+taskText(t));
      }
      officeTaskBaseline=true;
    }
    renderOfficeDetails();
    officeIngestEvents(selected,journal.data,sup,research.error?null:research.data,quant.error?null:quant.data,stamp);
    drawOffice();
    showServerRows('server-journal', journal.data.length ? journal.data.map(entry =>
      quoteClock.format(Date.parse(entry.quote_at)) + ' · ' + label(entry.strategy) + ' · ' + entry.message)
      : ['Nenhum sinal de entrada ou saída registrado nesta sessão.']);
  } catch {
    ui('server-status').textContent = 'Não foi possível consultar o histórico do servidor. Tente atualizar.';
    officeReports={};officeReplay=[];officeReplayActive=false;officeContext='Consulta ao servidor indisponível.';renderOfficeDetails();officeControlState();
  } finally {
    serverRequest = false;
  }
}

ui('mode-server').addEventListener('click', () => switchAgencyMode('server'));
ui('server-refresh').addEventListener('click', refreshServerDesk);
ui('server-day').addEventListener('change', event => {
  serverDay = event.target.value;
  refreshServerDesk();
});
new MutationObserver(() => {
  if (!agency.classList.contains('hidden') && mode === 'server') refreshServerDesk();
}).observe(agency, { attributes: true, attributeFilter: ['class'] });

syncPaperAccount();
switchAgencyMode('server');
officeControlState();officeStartLoop();initOfficeHQ();
