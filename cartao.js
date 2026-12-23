// Desenha o cartão direto no canvas: a tela e o PNG são a mesma imagem, sem biblioteca
const tela = document.getElementById('cartao'), ctx = tela.getContext('2d');
const aviso = document.getElementById('aviso'), botao = document.getElementById('baixar');
const param = new URLSearchParams(location.search).get('data');
const data = /^\d{4}-\d{2}-\d{2}$/.test(param) && !isNaN(Date.parse(param)) ? param : amanhaStr();

const fonte = (tam, peso = 700) => ctx.font = `${peso} ${tam}px 'Segoe UI', system-ui, sans-serif`;
function escrever(txt, x, y, cor, tam, alinhar = 'left') {
  fonte(tam); ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y);
}
function caixa(x, y, l, a, cor, raio = 16) {
  ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x, y, l, a, raio); ctx.fill();
}
// Reduz a fonte até caber; se ainda não couber, corta com reticências
function ajustar(txt, x, y, largura, max, min, cor = '#fff', alinhar = 'left') {
  let tam = max, t = String(txt || '');
  for (fonte(tam); tam > min && ctx.measureText(t).width > largura; fonte(--tam));
  if (ctx.measureText(t).width > largura) {
    while (t && ctx.measureText(t + '…').width > largura) t = t.slice(0, -1);
    t = t.trim() + '…';
  }
  escrever(t, x, y, cor, tam, alinhar);
}

// crossOrigin evita "contaminar" o canvas: escudo sem permissão falha e vira iniciais
function carregar(url) {
  return new Promise(ok => {
    if (!url) return ok(null);
    const img = new Image();
    const fim = r => { clearTimeout(prazo); ok(r); };
    const prazo = setTimeout(() => fim(null), 8000);
    img.crossOrigin = 'anonymous';
    img.onload = () => fim(img);
    img.onerror = () => fim(null);
    img.src = url;
  });
}
function escudo(img, nome, x, y) {
  const L = 76;
  if (img) {
    const w = img.width || L, h = img.height || L, e = Math.min(L / w, L / h);
    ctx.shadowColor = 'rgba(255,255,255,.6)'; ctx.shadowBlur = 3;
    ctx.drawImage(img, x + (L - w * e) / 2, y - h * e / 2, w * e, h * e);
    ctx.shadowBlur = 0;
  } else {
    caixa(x, y - L / 2, L, L, '#334155', L / 2);
    const iniciais = String(nome || '?').split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
    escrever(iniciais, x + L / 2, y, '#fff', 30, 'center');
  }
}

function fundo() {
  caixa(0, 0, 1600, 900, '#0d1117', 0);
  escrever('ONDE VAI PASSAR', 40, 62, '#ff6b35', 52);
  const quando = data === amanhaStr() ? 'Jogos de amanhã' : data === hojeStr() ? 'Jogos de hoje' : 'Jogos';
  escrever(`${quando} e onde assistir • ${data.slice(8)}/${data.slice(5, 7)}`, 40, 132, '#fff', 54);
  caixa(0, 806, 1600, 94, '#e85d04', 0);
  escrever('Agenda completa: brunorb99.github.io/onde-vai-passar', 800, 854, '#fff', 46, 'center');
}

function linha(j, imgs, y, alt) {
  const meio = y + alt / 2;
  const madrugada = j.horario < '06:00';
  caixa(40, y, 1520, alt, '#1c2230');
  caixa(40, y, 8, alt, '#e85d04', 4);
  escrever(j.horario, 140, meio - (madrugada ? 15 : 0), '#fff', 50, 'center');
  if (madrugada) {
    caixa(72, meio + 17, 136, 30, '#312e81', 8);
    escrever('madrugada', 140, meio + 32, '#c7d2fe', 22, 'center');
  }
  escudo(imgs[0], j.mandante, 235, meio);
  ajustar(j.mandante, 327, meio, 390, 46, 30);
  escrever('x', 746, meio, '#94a3b8', 36, 'center');
  escudo(imgs[1], j.visitante, 776, meio);
  ajustar(j.visitante, 868, meio, 374, 46, 30);
  // Canal principal: o primeiro de grande alcance ou, se não houver, o primeiro
  const canais = listaCanais(j);
  const canal = canais.find(c => CANAIS_POPULARES.test(normalizar(c))) || canais[0];
  if (!canal) return;
  const chave = Object.keys(MARCAS).find(k => normalizar(canal) === k || normalizar(canal).startsWith(k + ' '));
  const [cor, texto = '#fff'] = MARCAS[chave] || ['#374151'];
  caixa(1260, meio - 33, 276, 66, cor, 12);
  ajustar(canal, 1398, meio, 252, 36, 24, texto, 'center');
}

async function gerar() {
  const snap = await db.ref('jogos').once('value');
  const jogos = Object.values(snap.val() || {}).filter(j => j && j.data === data && j.horario);
  const lista = selecionarDestaques(jogos);
  const imagens = await Promise.all(lista.map(j => Promise.all([carregar(j.logoMandante), carregar(j.logoVisitante)])));
  fundo();
  if (!lista.length) {
    escrever(jogos.length ? 'Nenhum destaque nesta data.' : 'Nenhum jogo cadastrado nesta data.', 800, 490, '#94a3b8', 54, 'center');
  }
  // Com menos de 5 jogos as linhas crescem um pouco e o bloco fica centralizado
  const alt = Math.min(140, (600 - 10 * (lista.length - 1)) / lista.length);
  const topo = 190 + (600 - (alt * lista.length + 10 * (lista.length - 1))) / 2;
  lista.forEach((j, i) => linha(j, imagens[i], topo + i * (alt + 10), alt));

  const falhas = lista.flatMap((j, i) => [j.logoMandante && !imagens[i][0] && j.mandante, j.logoVisitante && !imagens[i][1] && j.visitante]).filter(Boolean);
  aviso.textContent = falhas.length ? 'Escudo trocado por iniciais (falhou ou o site de origem não permite): ' + falhas.join(', ') : 'Cartão pronto.';
  botao.disabled = false;
}
botao.onclick = () => tela.toBlob(blob => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `onde-vai-passar-${data}.png`;
  a.click();
});
gerar().catch(() => aviso.textContent = 'Não foi possível carregar os jogos. Verifique a conexão e recarregue.');
