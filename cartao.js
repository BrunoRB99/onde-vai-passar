const tela = document.getElementById('cartao');
ctx = tela.getContext('2d');

function fundo() {
  caixa(0, 0, 1600, 900, '#0d1117', 0);
  escrever('ONDE VAI PASSAR', 40, 62, '#ff6b35', 52);
  const quando = data === amanhaStr() ? 'Jogos de amanhã' : data === hojeStr() ? 'Jogos de hoje' : 'Jogos';
  escrever(`${quando} e onde assistir • ${data.slice(8)}/${data.slice(5, 7)}`, 40, 132, '#fff', 54);
  rodape(806);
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
