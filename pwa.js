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
  el('btnInstalar').onclick = () => {
    if (convite) {
      convite.prompt();
      convite = null;
      el('btnInstalar').hidden = true;
    } else if (noX && !ios) {
      // Android: pede para abrir a mesma página no Chrome
      location.href = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;end';
    } else if (noX) {
      alert('Dentro do X não dá para instalar. Abra esta página no Safari pelo menu do navegador do X, toque em Compartilhar e depois em Adicionar à Tela de Início.');
    } else if (chromeIos) {
      alert('No Chrome, toque em Compartilhar (na barra de endereço) e depois em Adicionar à Tela de Início.');
    } else {
      alert('No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Se você abriu por outro aplicativo, abra primeiro no Safari.');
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
