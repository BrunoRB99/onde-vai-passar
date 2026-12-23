// =================== TEMA, INSTALAÇÃO E CONEXÃO (só página pública) ===================
(function () {
  const el = id => document.getElementById(id);
  const raiz = document.documentElement;

  // ---------- Tema ----------
  function aplicarTema(tema) {
    raiz.dataset.theme = tema;
    document.querySelector('meta[name="theme-color"]').content = tema === 'light' ? '#ffffff' : '#0f172a';
    el('btnTema').textContent = tema === 'light' ? '🌙' : '☀️';
    el('btnTema').setAttribute('aria-label', tema === 'light' ? 'Usar tema escuro' : 'Usar tema claro');
  }
  aplicarTema(raiz.dataset.theme);
  el('btnTema').onclick = () => {
    const novo = raiz.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('ovp-tema', novo); } catch (e) {}
    aplicarTema(novo);
  };
  // Sem escolha manual, acompanha o aparelho
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', ev => {
    let salvo; try { salvo = localStorage.getItem('ovp-tema'); } catch (e) {}
    if (!salvo) aplicarTema(ev.matches ? 'light' : 'dark');
  });

  // ---------- Instalação ----------
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let convite = null;
  // Navegador interno do X: não instala aplicativos
  const noX = /TwitterAndroid|Twitter for i(Phone|Pad)/i.test(navigator.userAgent);
  const chromeIos = /CriOS/.test(navigator.userAgent);
  el('btnInstalar').hidden = !!instalado || !(ios || noX);
  addEventListener('beforeinstallprompt', ev => {
    ev.preventDefault();
    convite = ev;
    el('btnInstalar').hidden = !!instalado;
  });
  addEventListener('appinstalled', () => el('btnInstalar').hidden = true);
  // Instruções dentro da página: navegadores internos podem bloquear alert()
  function instruir(texto) {
    let caixa = el('instrucoes');
    if (!caixa) {
      caixa = document.createElement('div');
      caixa.id = 'instrucoes';
      caixa.className = 'card';
      document.querySelector('main').prepend(caixa);
    }
    const link = location.origin + location.pathname;
    const android = /android/i.test(navigator.userAgent);
    const intent = 'intent://' + location.host + location.pathname + '#Intent;scheme=https;package=com.android.chrome;end';
    caixa.innerHTML = `<p>${texto}</p>
      <input readonly value="${link}" aria-label="Link do site" style="width:100%;margin:10px 0;padding:10px">
      <button class="btn-topo" data-copiar>Copiar link</button>
      ${noX && android ? `<a class="btn-topo" style="display:inline-block;text-decoration:none" href="${intent}">Abrir no Chrome</a>` : ''}
      <button class="btn-topo" data-fechar>Fechar</button>`;
    caixa.querySelector('[data-fechar]').onclick = () => caixa.remove();
    caixa.querySelector('[data-copiar]').onclick = async ev => {
      const botao = ev.target;
      try {
        await navigator.clipboard.writeText(link);
        botao.textContent = 'Copiado';
      } catch (e) {
        caixa.querySelector('input').select();
        botao.textContent = document.execCommand('copy') ? 'Copiado' : 'Segure o link para copiar';
      }
    };
    caixa.scrollIntoView({ block: 'center' });
  }

  el('btnInstalar').onclick = () => {
    if (convite) {
      convite.prompt();
      convite = null;
      el('btnInstalar').hidden = true;
    } else if (noX) {
      instruir(`Dentro do X não dá para instalar. Copie o link, abra o ${ios ? 'Safari' : 'Chrome'}, cole na barra de endereço e instale por lá.`);
    } else if (chromeIos) {
      instruir('No Chrome, toque em Compartilhar (na barra de endereço) e depois em Adicionar à Tela de Início.');
    } else {
      instruir('No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Se você abriu por outro aplicativo, copie o link e abra no Safari.');
    }
  };

  // ---------- Sem conexão: esconde a agenda ----------
  function conexao() {
    const fora = !navigator.onLine || typeof firebase === 'undefined';
    document.body.classList.toggle('sem-conexao', fora);
    el('offline').hidden = !fora;
  }
  addEventListener('offline', conexao);
  addEventListener('online', () => typeof firebase === 'undefined' ? location.reload() : conexao());
  conexao();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
