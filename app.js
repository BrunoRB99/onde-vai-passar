// =================== FIREBASE ===================
const firebaseConfig = {
  apiKey: "AIzaSyDauTkHFVnMXWvGh8czNwIJ3O5Q2j1e-Q0",
  authDomain: "onde-vai-passar-ceda8.firebaseapp.com",
  databaseURL: "https://onde-vai-passar-ceda8-default-rtdb.firebaseio.com",
  projectId: "onde-vai-passar-ceda8",
  storageBucket: "onde-vai-passar-ceda8.firebasestorage.app",
  messagingSenderId: "885400920326",
  appId: "1:885400920326:web:2866a629824fa256c8fe87"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// =================== STORAGE (Firebase) ===================

function getJogos(callback) {
  db.ref('jogos').once('value', snap => {
    const val = snap.val();
    callback(val ? Object.values(val) : []);
  });
}
function saveJogo(jogo) { db.ref('jogos/' + jogo.id).set(jogo); }
function deleteJogo(id) { db.ref('jogos/' + id).remove(); }

function getEsportes(callback) {
  db.ref('esportes').once('value', snap => { callback(snap.val() || []); });
}
function saveEsportes(lista) { db.ref('esportes').set(lista); }

function getCampeonatos(callback) {
  db.ref('campeonatos').once('value', snap => { callback(snap.val() || {}); });
}
function saveCampeonatos(obj) { db.ref('campeonatos').set(obj); }

function getTimes(callback) {
  db.ref('times').once('value', snap => { callback(snap.val() || {}); });
}
function saveTimes(obj) { db.ref('times').set(obj); }

function salvarEscudoTime(nome, url) {
  if (!nome || !url) return;
  getTimes(times => {
    times[nome.trim()] = url.trim();
    saveTimes(times);
  });
}

function buscarEscudo(nome, callback) {
  if (!nome) { callback(''); return; }
  getTimes(times => { callback(times[nome.trim()] || ''); });
}

function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatarRodada(valor) {
  if (!valor) return '';
  // Se for só número, adiciona "ª Rodada"
  if (/^\d+$/.test(valor)) return valor + 'ª Rodada';
  return valor;
}

function iconeEsporte(esporte) {
  if (!esporte) return '';
  const nome = esporte.toLowerCase();
  if (nome.includes('futebol americano')) return '🏈';
  if (nome.includes('futebol')) return '⚽';
  if (nome.includes('vôlei') || nome.includes('volei')) return '🏐';
  if (nome.includes('basquete') || nome.includes('basketball')) return '🏀';
  if (nome.includes('tênis') || nome.includes('tenis')) return '🎾';
  if (nome.includes('natação') || nome.includes('natacao')) return '🏊';
  if (nome.includes('nfl')) return '🏈';
  if (nome.includes('nba')) return '🏀';
  return '';
}

// =================== AUTO STATUS ===================
function verificarStatusAutomatico() {
  const agora = new Date();
  const hoje = hojeStr();
  const horaAtual = agora.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });

  getJogos(jogos => {
    let alterou = false;
    jogos.forEach(j => {
      if (j.data === hoje && j.status === 'agendado' && j.horario <= horaAtual) {
        j.status = 'aovivo';
        saveJogo(j);
        alterou = true;
      }
    });
    if (alterou) renderAdmin();
  });
}

// Só o admin grava status no banco; a página pública calcula o selo no navegador
if (document.getElementById('formJogo')) {
  verificarStatusAutomatico();
  setInterval(verificarStatusAutomatico, 60000);
}

// =================== STATUS ===================
const STATUS_LABELS = {
  agendado:  { label: '📅 Agendado',  cls: 'status-agendado' },
  aovivo:    { label: '🔴 Ao Vivo',   cls: 'status-aovivo'  },
  pausado:   { label: '⏸️ Pausado',   cls: 'status-pausado' },
  encerrado: { label: '✅ Encerrado', cls: 'status-encerrado'},
};

// Data de hoje no fuso de Brasília (AAAA-MM-DD)
function hojeStr() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

// =================== MODO LOTE ===================
function toggleModoLote() {
  const ativo = document.getElementById('modoLote').checked;
  const campos = [
    document.getElementById('esporteJogo'),
    document.getElementById('campeonato'),
    document.getElementById('rodada'),
    document.getElementById('dataJogo'),
  ];
  campos.forEach(c => {
    if (!c) return;
    c.disabled = ativo;
    c.closest('.form-group').style.opacity = ativo ? '0.5' : '1';
  });
}

// =================== ADMIN — INIT ===================

// =================== ADMIN — INIT ===================
function initAdmin() {
  renderListaEsportes();
  renderSelectsEsporte();
  renderAdmin();
  document.getElementById('dataJogo').value = hojeStr();
}

// =================== ESPORTES ===================
function adicionarEsporte() {
  const input = document.getElementById('inputNovoEsporte');
  const nome = input.value.trim();
  if (!nome) return;

  getEsportes(esportes => {
    if (esportes.includes(nome)) { alert('Este esporte já está cadastrado.'); return; }
    esportes.push(nome);
    saveEsportes(esportes);
    input.value = '';
    renderListaEsportes();
    renderSelectsEsporte();
  });
}

function excluirEsporte(nome) {
  if (!confirm(`Excluir o esporte "${nome}"?\nTodos os campeonatos vinculados a ele também serão removidos.`)) return;

  getEsportes(esportes => {
    saveEsportes(esportes.filter(e => e !== nome));
    getCampeonatos(campeonatos => {
      delete campeonatos[nome];
      saveCampeonatos(campeonatos);
      renderListaEsportes();
      renderSelectsEsporte();
      renderCampeonatosPorEsporte();
    });
  });
}

function renderListaEsportes() {
  const container = document.getElementById('listaEsportes');
  if (!container) return;

  getEsportes(esportes => {
    if (!esportes.length) {
      container.innerHTML = `<p class="empty-msg">Nenhum esporte cadastrado.</p>`;
      return;
    }
    container.innerHTML = esportes.map(e => `
      <div class="tag-item">
        ${e}
        <button onclick="excluirEsporte('${e.replace(/'/g, "\\'")}')">✕</button>
      </div>
    `).join('');
  });
}

function renderSelectsEsporte() {
  getEsportes(esportes => {
    const optionsHtml = esportes.map(e => `<option value="${e}">${e}</option>`).join('');
    const sel1 = document.getElementById('esporteCampeonato');
    const sel2 = document.getElementById('esporteJogo');
    if (sel1) sel1.innerHTML = `<option value="">— Selecione um esporte primeiro —</option>` + optionsHtml;
    if (sel2) sel2.innerHTML = `<option value="">— Selecione o esporte —</option>` + optionsHtml;
  });
}

// =================== CAMPEONATOS ===================
function adicionarCampeonato() {
  const esporte = document.getElementById('esporteCampeonato').value;
  if (!esporte) { alert('Selecione um esporte primeiro.'); return; }
  const nome = document.getElementById('inputNovoCampeonato').value.trim();
  if (!nome) return;
  const bandeira = document.getElementById('inputBandeiraCampeonato').value.trim();

  getCampeonatos(campeonatos => {
    if (!campeonatos[esporte]) campeonatos[esporte] = [];
    if (campeonatos[esporte].some(c => (c.nome || c) === nome)) {
      alert('Este campeonato já está cadastrado para este esporte.'); return;
    }
    campeonatos[esporte].push({ nome, bandeira });
    saveCampeonatos(campeonatos);
    document.getElementById('inputNovoCampeonato').value = '';
    document.getElementById('inputBandeiraCampeonato').value = '';
    renderCampeonatosPorEsporte();
  });
}

function excluirCampeonato(esporte, idx) {
  if (!confirm('Excluir este campeonato?')) return;
  getCampeonatos(campeonatos => {
    campeonatos[esporte].splice(idx, 1);
    saveCampeonatos(campeonatos);
    renderCampeonatosPorEsporte();
  });
}

function renderCampeonatosPorEsporte() {
  const esporte = document.getElementById('esporteCampeonato')?.value;
  const bloco = document.getElementById('blocoCampeonato');
  const container = document.getElementById('listaCampeonatos');
  if (!bloco || !container) return;
  if (!esporte) { bloco.style.display = 'none'; return; }
  bloco.style.display = 'block';

  getCampeonatos(campeonatos => {
    const lista = campeonatos[esporte] || [];
    if (!lista.length) {
      container.innerHTML = `<p class="empty-msg">Nenhum campeonato cadastrado para este esporte.</p>`;
      return;
    }
    container.innerHTML = lista.map((c, i) => {
      const nome = c.nome || c;
      const bandeira = c.bandeira || '';
      return `<div class="tag-item">
        ${bandeira} ${nome}
        <button onclick="excluirCampeonato('${esporte.replace(/'/g, "\\'")}', ${i})">✕</button>
      </div>`;
    }).join('');
  });
}

function carregarCampeonatosNoForm(callback) {
  const esporte = document.getElementById('esporteJogo')?.value;
  const select = document.getElementById('campeonato');
  if (!select) return;
  if (!esporte) {
    select.innerHTML = `<option value="">— Selecione o campeonato —</option>`;
    return;
  }
  getCampeonatos(campeonatos => {
    const lista = campeonatos[esporte] || [];
    select.innerHTML = `<option value="">— Selecione o campeonato —</option>` +
      lista.map(c => {
        const nome = c.nome || c;
        const bandeira = c.bandeira || '';
        return `<option value="${nome}" data-bandeira="${bandeira}">${bandeira} ${nome}</option>`;
      }).join('');
    if (callback) callback(); // ← executa só depois de carregar
  });
}

// =================== ADMIN — JOGOS ===================
function renderAdmin() {
  const container = document.getElementById('tabelaJogos');
  if (!container) return;

  getJogos(jogos => {
    if (!jogos.length) {
      container.innerHTML = `<p class="empty-msg">Nenhum jogo cadastrado.</p>`;
      return;
    }

    const sorted = [...jogos].sort((a, b) => {
      if (a.data !== b.data) return (a.data || '').localeCompare(b.data || '');
      return a.horario.localeCompare(b.horario);
    });

    const porData = {};
    sorted.forEach(j => {
      const d = j.data || 'Sem data';
      if (!porData[d]) porData[d] = [];
      porData[d].push(j);
    });

    const hoje = hojeStr();
    let html = '';

    for (const [data, lista] of Object.entries(porData)) {
      let dataLabel = data;
      if (data !== 'Sem data') {
        const d = new Date(data + 'T12:00:00');
        dataLabel = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }
      const isHoje = data === hoje;

      html += `<div class="admin-data-header ${isHoje ? 'admin-data-hoje' : ''}">
        📅 ${dataLabel}${isHoje ? ' <span class="badge-hoje">Hoje</span>' : ''}
      </div>`;

      const rows = lista.map(j => {
        const st = STATUS_LABELS[j.status] || STATUS_LABELS.agendado;
        const isLive = j.status === 'aovivo';
        const isPaused = j.status === 'pausado';
        return `<tr>
          <td><span class="hora-badge">${j.horario}</span></td>
          <td>
            <span class="jogo-nome">${j.mandante} x ${j.visitante}</span>
            <span class="jogo-camp">${j.esporte ? j.esporte + ' · ' : ''}${j.campeonato}${j.rodada ? ' · ' + j.rodada : ''}</span>
          </td>
          <td><div class="canais-list">${j.canais}</div></td>
          <td><span class="status-badge ${st.cls}">${st.label}</span></td>
          <td>
            <div class="acoes">
              ${!isLive && !isPaused && j.status !== 'encerrado' ? `<button class="btn-acao btn-live" onclick="setStatus('${j.id}','aovivo')">▶ Live</button>` : ''}
              ${isLive ? `<button class="btn-acao btn-pause" onclick="setStatus('${j.id}','pausado')">⏸</button>` : ''}
              ${isPaused ? `<button class="btn-acao btn-live" onclick="setStatus('${j.id}','aovivo')">▶</button>` : ''}
              ${j.status !== 'encerrado' ? `<button class="btn-acao btn-end" onclick="setStatus('${j.id}','encerrado')">✓ Fim</button>` : ''}
              <button class="btn-acao btn-edit" onclick="editarJogo('${j.id}')">✏️</button>
              <button class="btn-acao btn-del" onclick="deletarJogo('${j.id}')">🗑</button>
            </div>
          </td>
        </tr>`;
      }).join('');

      html += `<table class="tabela-admin">
        <thead><tr><th>Hora</th><th>Jogo</th><th>Canais</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    }

    container.innerHTML = html;
  });
}

function setStatus(id, status) {
  getJogos(jogos => {
    const jogo = jogos.find(j => j.id === id);
    if (jogo) { jogo.status = status; saveJogo(jogo); renderAdmin(); }
  });
}

function deletarJogo(id) {
  if (!confirm('Remover este jogo?')) return;
  deleteJogo(id);
  renderAdmin();
}

function editarJogo(id) {
  getJogos(jogos => {
    const jogo = jogos.find(j => j.id === id);
    if (!jogo) return;

    document.getElementById('editId').value = jogo.id;
    document.getElementById('esporteJogo').value = jogo.esporte || '';
    carregarCampeonatosNoForm(() => {
  document.getElementById('campeonato').value = jogo.campeonato;
});
    document.getElementById('mandante').value = jogo.mandante;
    document.getElementById('visitante').value = jogo.visitante;
    document.getElementById('horario').value = jogo.horario;
    document.getElementById('rodada').value = jogo.rodada || '';
    document.getElementById('status').value = jogo.status;
    document.getElementById('canais').value = jogo.canais;
    document.getElementById('logoMandante').value = jogo.logoMandante || '';
    document.getElementById('logoVisitante').value = jogo.logoVisitante || '';
    document.getElementById('dataJogo').value = jogo.data || hojeStr();

    document.getElementById('formTitle').textContent = 'Editar Jogo';
    document.getElementById('btnSalvar').textContent = '💾 Atualizar Jogo';
    document.getElementById('btnCancelar').style.display = 'inline-block';
    document.getElementById('formJogo').scrollIntoView({ behavior: 'smooth' });
  });
}

function cancelarEdicao() {
  document.getElementById('formJogo').reset();
  document.getElementById('editId').value = '';
  document.getElementById('campeonato').innerHTML = `<option value="">— Selecione o campeonato —</option>`;
  document.getElementById('formTitle').textContent = 'Adicionar Jogo';
  document.getElementById('btnSalvar').textContent = '✅ Salvar Jogo';
  document.getElementById('btnCancelar').style.display = 'none';
  const dataField = document.getElementById('dataJogo');
if (dataField) dataField.value = hojeStr();
}

function limparTodos() {
  if (!confirm('Remover TODOS os jogos? Esta ação não pode ser desfeita.')) return;
  db.ref('jogos').remove();
  renderAdmin();
}

// =================== FORM SUBMIT ===================
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('formJogo');
  if (!form) return;

  document.getElementById('mandante')?.addEventListener('input', () => {
  const nome = document.getElementById('mandante').value.trim();
  const campoLogo = document.getElementById('logoMandante');
  if (!nome) { campoLogo.value = ''; return; }
  buscarEscudo(nome, url => {
    if (url) campoLogo.value = url;
  });
});

document.getElementById('visitante')?.addEventListener('input', () => {
  const nome = document.getElementById('visitante').value.trim();
  const campoLogo = document.getElementById('logoVisitante');
  if (!nome) { campoLogo.value = ''; return; }
  buscarEscudo(nome, url => {
    if (url) campoLogo.value = url;
  });
});

  // Enter nos campos de esporte/campeonato dispara o botão correto
  document.getElementById('inputNovoEsporte')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); adicionarEsporte(); }
  });
  document.getElementById('inputNovoCampeonato')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); adicionarCampeonato(); }
  });

  form.addEventListener('submit', (e) => {
  e.preventDefault();
  const editId = document.getElementById('editId').value;

  const jogo = {
    id: editId || gerarId(),
    esporte: document.getElementById('esporteJogo').value.trim(),
    campeonato: document.getElementById('campeonato').value.trim(),
    bandeiraCampeonato: document.getElementById('campeonato').selectedOptions[0]?.dataset.bandeira || '',
    mandante: document.getElementById('mandante').value.trim(),
    visitante: document.getElementById('visitante').value.trim(),
    horario: document.getElementById('horario').value,
    rodada: formatarRodada(document.getElementById('rodada').value.trim()),
    status: document.getElementById('status').value,
    canais: document.getElementById('canais').value.trim(),
    logoMandante: document.getElementById('logoMandante').value.trim(),
    logoVisitante: document.getElementById('logoVisitante').value.trim(),
    data: document.getElementById('dataJogo').value,
  };

  saveJogo(jogo);
  getTimes(times => {
  if (jogo.mandante && jogo.logoMandante) times[jogo.mandante.trim()] = jogo.logoMandante.trim();
  if (jogo.visitante && jogo.logoVisitante) times[jogo.visitante.trim()] = jogo.logoVisitante.trim();
  saveTimes(times);
});

  const modoLote = document.getElementById('modoLote')?.checked;
  if (modoLote) {
    const esporteSalvo = document.getElementById('esporteJogo').value;
    const campeonatoSalvo = document.getElementById('campeonato').value;
    const rodadaSalva = document.getElementById('rodada').value;
    const dataSalva = document.getElementById('dataJogo').value;

    document.getElementById('editId').value = '';
    document.getElementById('mandante').value = '';
    document.getElementById('visitante').value = '';
    document.getElementById('logoMandante').value = '';
    document.getElementById('logoVisitante').value = '';
    document.getElementById('horario').value = '';
    document.getElementById('canais').value = '';
    document.getElementById('status').value = 'agendado';

    document.getElementById('esporteJogo').value = esporteSalvo;
carregarCampeonatosNoForm(() => {
  document.getElementById('campeonato').value = campeonatoSalvo;
});
document.getElementById('rodada').value = rodadaSalva;
document.getElementById('dataJogo').value = dataSalva;
document.getElementById('modoLote').checked = true;
toggleModoLote();
  } else {
    cancelarEdicao();
  }

  setTimeout(() => renderAdmin(), 300); // aguarda Firebase gravar

  const btn = document.getElementById('btnSalvar');
  btn.textContent = '✅ Salvo!';
  setTimeout(() => { btn.textContent = '✅ Salvar Jogo'; }, 1500);
});
});