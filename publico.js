// =================== PÁGINA PÚBLICA ===================
const SITE = 'https://brunorb99.github.io/onde-vai-passar/';
const DURACAO_AOVIVO = 150 * 60000;      // 2h30
const DURACAO_AGENDA = 120 * 60000;      // 2h

const $ = id => document.getElementById(id);
let jogosTodos = [], abaAtiva = 'todos', alternados = new Set();
const paramData = new URLSearchParams(location.search).get('data');
let dataEscolhida = /^\d{4}-\d{2}-\d{2}$/.test(paramData) && !isNaN(Date.parse(paramData)) ? paramData : null;
const dataAtual = () => dataEscolhida || hojeStr();

// ---------- Favoritos (localStorage) ----------
let favoritos = new Set();
try { favoritos = new Set(JSON.parse(localStorage.getItem('ovp-favoritos')) || []); } catch (e) {}
const ehFavorito = j => favoritos.has(normalizar(j.mandante)) || favoritos.has(normalizar(j.visitante));

// ---------- Destaques recolhíveis ----------
let recolhido = false;
try { recolhido = localStorage.getItem('ovp-destaques-recolhidos') === '1'; } catch (e) {}
function secaoDestaques(lista) {
  if (!lista.length) return '';
  return `<section class="destaques ${recolhido ? 'recolhido' : ''}">
    <h2 class="secao-titulo"><button data-recolher aria-expanded="${!recolhido}" aria-controls="listaDestaques">⭐ Destaques <span aria-hidden="true">${recolhido ? '▸' : '▾'}</span></button></h2>
    <div class="recolhivel" id="listaDestaques"><div>${lista.map(j => cartao(j)).join('')}</div></div></section>`;
}
function alternarDestaques(botao) {
  recolhido = !recolhido;
  try { localStorage.setItem('ovp-destaques-recolhidos', recolhido ? '1' : '0'); } catch (e) {}
  // Só troca a classe (sem redesenhar), para a transição aparecer
  botao.closest('section').classList.toggle('recolhido', recolhido);
  botao.setAttribute('aria-expanded', !recolhido);
  botao.querySelector('span').textContent = recolhido ? '▸' : '▾';
}
const emojiHtml = e => (urlEmoji(e) ? `<img class="emoji" src="${urlEmoji(e)}" alt="${esc(e)}" onerror="this.replaceWith(this.alt)">` : esc(e)) + ' ';

// ---------- Status ----------
function situacao(j, agora = Date.now()) {
  if (j.status === 'encerrado' || j.status === 'pausado') return j.status;
  const passou = agora - inicio(j);
  if (passou >= DURACAO_AOVIVO) return 'encerrado';
  return passou >= 0 || j.status === 'aovivo' ? 'aovivo' : 'agendado';
}
const SELOS_STATUS = { aovivo: 'AO VIVO', pausado: 'Pausado', encerrado: 'Encerrado' };

// Na página pública, encerrados ficam fora dos destaques
const destaques = jogos => selecionarDestaques(jogos.filter(j => situacao(j) !== 'encerrado'));

// ---------- Agenda e compartilhamento ----------
const dataUtc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
function evento(j) {
  const canais = listaCanais(j).join(', ');
  return {
    titulo: `${j.mandante} x ${j.visitante}`,
    ini: dataUtc(inicio(j)), fim: dataUtc(inicio(j) + DURACAO_AGENDA),
    descricao: [j.campeonato, j.rodada, 'Canais: ' + canais].filter(Boolean).join('\n'),
    local: 'Onde assistir: ' + canais
  };
}
function linkGoogle(j) {
  const e = evento(j);
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams(
    { action: 'TEMPLATE', text: e.titulo, dates: `${e.ini}/${e.fim}`, details: e.descricao, location: e.local });
}
function textoCompartilhar(j) {
  const dia = j.data === hojeStr() ? 'Hoje' : j.data === amanhaStr() ? 'Amanhã' : j.data.split('-').reverse().slice(0, 2).join('/');
  const canais = listaCanais(j).map((c, i) => {
    const artigo = /^(globo|record|band|espn|cazetv|redetv|ge tv|max|paramount)/.test(normalizar(c)) ? 'na ' : 'no ';
    return artigo + c;
  }).join(' e ');
  return `${dia}, ${j.horario.replace(':00', 'h').replace(':', 'h')}, ${j.mandante} x ${j.visitante} ${canais}. Agenda completa: ${SITE}`;
}
function avisar(msg) {
  $('aviso').textContent = msg;
  $('aviso').hidden = false;
  setTimeout(() => $('aviso').hidden = true, 2000);
}
async function compartilhar(j) {
  const text = textoCompartilhar(j);
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    avisar('Copiado');
  } catch (e) {
    if (e.name !== 'AbortError') avisar('Não foi possível compartilhar');
  }
}

// ---------- Montagem da tela ----------
// A última palavra e o "x" ficam juntos, para o "x" nunca sobrar sozinho numa linha no celular
function nomeComX(nome, vs) {
  if (!vs) return esc(nome);
  const palavras = String(nome || '').split(' '), ultima = palavras.pop();
  return esc(palavras.join(' ')) + (palavras.length ? ' ' : '') + `<span class="fim">${esc(ultima)}${vs}</span>`;
}

function cartao(j, marcar) {
  const s = situacao(j);
  const time = (nome, logo, vs = '') => `<span class="time"><button class="estrela" data-fav="${esc(nome)}" aria-pressed="${favoritos.has(normalizar(nome))}" aria-label="Favoritar ${esc(nome)}">${favoritos.has(normalizar(nome)) ? '★' : '☆'}</button>` +
    (logo ? `<img class="escudo" src="${esc(logo)}" alt="" onerror="this.remove()">` : '') + `<span class="nome">${nomeComX(nome, vs)}</span></span>`;
  return `<div class="jogo-card ${s} ${marcar ? 'eh-destaque' : ''}">
    <div class="jogo-hora"><div class="hora">${esc(j.horario)}</div>${SELOS_STATUS[s] ? `<span class="status-badge status-${s}">${SELOS_STATUS[s]}</span>` : ''}</div>
    <div class="jogo-info">
      ${marcar ? '<div class="marca-destaque">Destaque do dia</div>' : ''}
      <div class="jogo-times">${time(j.mandante, j.logoMandante, ' <span class="vs">x</span>')} ${time(j.visitante, j.logoVisitante)}</div>
      <div class="jogo-canais-pub">${listaCanais(j).map(seloCanal).join('')}</div>
      <div class="acoes-jogo">
        <a href="${esc(linkGoogle(j))}" target="_blank" rel="noopener">Adicionar à agenda</a>
        <div><button data-share="${esc(j.id)}">Compartilhar</button></div>
      </div>
    </div></div>`;
}

// Agrupa por campeonato e rodada; encerrados ficam no próprio grupo, na ordem de horário
function grupos(jogos, abrirTudo, emDestaque) {
  const mapa = new Map();
  [...jogos].sort((a, b) => inicio(a) - inicio(b))
    .forEach(j => {
      const chave = [j.campeonato, j.rodada].join('|');
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(j);
    });
  return [...mapa].map(([chave, lista]) => {
    const g = lista[0];
    // Em "Todos" começa aberto; num esporte específico começa fechado
    const aberto = abrirTudo || (abaAtiva === 'todos') !== alternados.has(chave);
    return `<div class="grupo-campeonato card">
      <div class="grupo-header" data-grupo="${esc(chave)}">
        <div class="grupo-header-left">
          <span class="camp-nome">${emojisDoGrupo(g).map(emojiHtml).join('')}${esc(g.campeonato)}</span>
          ${g.rodada ? `<span class="camp-rodada">${esc(g.rodada)}</span>` : ''}
          <span class="camp-count">${lista.length} jogo${lista.length > 1 ? 's' : ''}</span>
        </div><span class="grupo-chevron ${aberto ? 'aberto' : ''}">▼</span>
      </div>
      <div class="grupo-jogos ${aberto ? 'aberto' : ''}">${lista.map(j => cartao(j, emDestaque.has(j.id))).join('')}</div>
    </div>`;
  }).join('');
}

function renderNavegacao() {
  const data = dataAtual();
  const rotulo = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  $('headerDate').textContent = new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('btnHoje').classList.toggle('ativa', data === hojeStr());
  $('btnAmanha').classList.toggle('ativa', data === amanhaStr());
  const outra = data !== hojeStr() && data !== amanhaStr();
  const proximos = [2, 3, 4, 5, 6, 7, 8].map(n => new Date(Date.parse(hojeStr() + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10));
  const comJogos = jogosTodos.map(j => j.data).concat(outra ? data : []);
  const futuras = [...new Set(proximos.concat(comJogos.filter(d => d > amanhaStr())))].sort();
  const passadas = [...new Set(comJogos.filter(d => d < hojeStr()))].sort().reverse();
  const opcoes = (titulo, datas) => datas.length ? `<optgroup label="${titulo}">${datas.map(d => `<option value="${esc(d)}">${rotulo(d)}</option>`).join('')}</optgroup>` : '';
  $('outraData').innerHTML = '<option value="">Outras datas</option>' + opcoes('Próximos dias', futuras) + opcoes('Anteriores', passadas);
  $('outraData').value = outra ? data : '';
  $('outraData').classList.toggle('ativa', outra);
}

function renderLista() {
  renderNavegacao();
  const busca = normalizar($('busca').value);
  $('soMeusBox').hidden = !favoritos.size;
  const soMeus = favoritos.size > 0 && $('soMeus').checked;

  const doDia = jogosTodos.filter(j => j.data === dataAtual() && (abaAtiva === 'todos' || j.esporte === abaAtiva));
  const jogos = doDia.filter(j => (!soMeus || ehFavorito(j)) &&
    (!busca || normalizar(j.mandante).includes(busca) || normalizar(j.visitante).includes(busca)));

  if (!jogos.length) {
    $('jogosContainer').innerHTML = `<div class="card empty-state"><p>${busca ? 'Nenhum jogo encontrado para essa busca.' : soMeus ? 'Seus times não jogam nesta data.' : 'Nenhum jogo cadastrado.'}</p>
      ${busca ? '<button class="limpar" data-limpar>Limpar busca</button>' : ''}</div>`;
    return;
  }
  // Durante a busca ou o filtro de favoritos, mostra só a lista, toda aberta
  const filtrando = busca || soMeus;
  const top = filtrando ? [] : destaques(jogos);
  const meus = filtrando ? [] : jogos.filter(ehFavorito).sort((a, b) => inicio(a) - inicio(b));
  const secao = (titulo, lista) => lista.length ? `<section><h2 class="secao-titulo">${titulo}</h2>${lista.map(j => cartao(j)).join('')}</section>` : '';
  $('jogosContainer').innerHTML = secao('Meus times', meus) + secaoDestaques(top) +
    (top.length || meus.length ? '<h2 class="secao-titulo">Todos os jogos</h2>' : '') +
    grupos(jogos, filtrando, new Set(top.map(j => j.id)));
}

// ---------- Eventos ----------
function escolherData(d) {
  dataEscolhida = d;
  alternados.clear();
  const url = new URL(location.href);
  url.searchParams.set('data', d);
  history.replaceState(null, '', url);
  renderLista();
}

function iniciar() {
  $('btnHoje').onclick = () => escolherData(hojeStr());
  $('btnAmanha').onclick = () => escolherData(amanhaStr());
  $('outraData').onchange = e => e.target.value && escolherData(e.target.value);
  $('busca').oninput = renderLista;
  $('soMeus').onchange = renderLista;
  document.querySelectorAll('.aba').forEach(btn => btn.onclick = () => {
    document.querySelectorAll('.aba').forEach(b => b.classList.toggle('ativa', b === btn));
    abaAtiva = btn.dataset.esporte;
    alternados.clear();
    renderLista();
  });
  $('jogosContainer').onclick = ev => {
    const el = ev.target.closest('[data-fav],[data-share],[data-grupo],[data-limpar],[data-recolher]');
    if (!el) return;
    const d = el.dataset;
    if ('recolher' in d) return alternarDestaques(el);
    const jogo = () => jogosTodos.find(j => j.id === d.share);
    if (d.share) return compartilhar(jogo());
    if (d.fav) {
      const nome = normalizar(d.fav);
      favoritos.has(nome) ? favoritos.delete(nome) : favoritos.add(nome);
      try { localStorage.setItem('ovp-favoritos', JSON.stringify([...favoritos])); } catch (e) {}
    }
    if (d.grupo) alternados.has(d.grupo) ? alternados.delete(d.grupo) : alternados.add(d.grupo);
    if ('limpar' in d) $('busca').value = '';
    renderLista();
  };
  // As abas ficam logo abaixo do cabeçalho, qualquer que seja a altura dele
  renderNavegacao();
  document.querySelector('.abas-container').style.top = document.querySelector('.header').offsetHeight + 'px';
  // Atualiza em tempo real (somente leitura) e revê os selos a cada minuto
  db.ref('jogos').on('value', snap => {
    jogosTodos = Object.values(snap.val() || {}).filter(j => j && j.data && j.horario);
    renderLista();
  });
  setInterval(() => { renderLista(); }, 60000);
}
iniciar();
