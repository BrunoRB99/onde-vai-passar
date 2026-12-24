// Agenda completa em imagem: 1600px de largura, altura conforme os jogos, no máximo 2 imagens
const esporte = new URLSearchParams(location.search).get('esporte');
const TOPO = 190, BASE = 114, MAXIMA = 2400;   // acima de 2400px o texto fica pequeno no celular
const ALT_GRUPO = 72, ALT_JOGO = 122;          // já incluem o espaçamento

const altura = itens => itens.reduce((t, i) => t + (i.jogo ? ALT_JOGO : ALT_GRUPO), 0);

// Mesma ordem da página pública: grupos (campeonato + rodada) pelo primeiro horário
function montarItens(jogos) {
  const grupos = new Map();
  [...jogos].sort((a, b) => inicio(a) - inicio(b)).forEach(j => {
    const chave = [j.campeonato, j.rodada].join('|');
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(j);
  });
  return [...grupos.values()].flatMap(lista => [
    { esporte: lista[0].esporte, bandeiraCampeonato: lista[0].bandeiraCampeonato, titulo: [lista[0].campeonato, lista[0].rodada].filter(Boolean).join(' • ') },
    ...lista.map(jogo => ({ jogo }))
  ]);
}

// Corta preferindo o espaço entre grupos; só corta dentro de um grupo se for preciso para caber
function dividir(itens) {
  const limite = MAXIMA - TOPO - BASE;
  if (altura(itens) <= limite) return [itens];
  const opcoes = [];
  let grupo;
  itens.forEach((item, i) => {
    if (!item.jogo) grupo = item;
    // nunca deixa um cabeçalho sozinho no fim da primeira imagem
    if (!i || !itens[i - 1].jogo) return;
    const resto = item.jogo ? [{ ...grupo, titulo: grupo.titulo + ' (continuação)' }, ...itens.slice(i)] : itens.slice(i);
    const partes = [itens.slice(0, i), resto];
    opcoes.push({ partes, entreGrupos: !item.jogo, maior: Math.max(...partes.map(altura)) });
  });
  if (!opcoes.length) return [itens];
  const melhor = lista => lista.sort((a, b) => a.maior - b.maior)[0];
  const limpo = melhor(opcoes.filter(o => o.entreGrupos));
  return (limpo && limpo.maior <= limite ? limpo : melhor(opcoes)).partes;
}

function desenhar(itens, imagens, emojis, numero, total) {
  const tela = document.createElement('canvas');
  tela.width = 1600;
  tela.height = TOPO + BASE + (altura(itens) || 300);
  ctx = tela.getContext('2d');
  caixa(0, 0, 1600, tela.height, '#0d1117', 0);
  escrever('ONDE VAI PASSAR', 40, 62, '#ff6b35', 52);
  const titulo = ['Agenda completa', esporte, `${data.slice(8)}/${data.slice(5, 7)}`].filter(Boolean).join(' • ');
  ajustar(titulo + (total > 1 ? ` (${numero}/${total})` : ''), 40, 132, 1520, 54, 34);
  if (!itens.length) escrever('Nenhum jogo cadastrado para esta seleção.', 800, TOPO + 150, '#94a3b8', 54, 'center');
  let y = TOPO;
  itens.forEach(item => {
    if (item.jogo) {
      linha(item.jogo, imagens.get(item.jogo), y, ALT_JOGO - 10);
      y += ALT_JOGO;
    } else {
      // Bandeira e bola: imagem do emoji; se não carregar, o próprio emoji em texto
      let x = 40;
      emojisDoGrupo(item).forEach(e => {
        const img = emojis.get(e);
        if (img) ctx.drawImage(img, x, y + 16, 44, 44);
        else {
          ctx.font = "40px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
          ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(e, x, y + 38, 52);
        }
        x += 58;
      });
      ajustar(item.titulo, x, y + 38, 1560 - x, 40, 28, '#ff6b35');
      y += ALT_GRUPO;
    }
  });
  rodape(tela.height - 94);
  document.getElementById('imagens').append(tela);
  criarBotao(tela, numero, total);
  return tela;
}

async function gerar() {
  const snap = await db.ref('jogos').once('value');
  const jogos = Object.values(snap.val() || {}).filter(j => j && j.data === data && j.horario &&
    (!esporte || normalizar(j.esporte) === normalizar(esporte)));
  const imagens = new Map(await Promise.all(jogos.map(async j =>
    [j, await Promise.all([carregar(j.logoMandante), carregar(j.logoVisitante)])])));
  const emojis = new Map(await Promise.all([...new Set(jogos.flatMap(emojisDoGrupo))]
    .map(async e => [e, await carregar(urlEmoji(e))])));
  const partes = dividir(montarItens(jogos));
  const telas = partes.map((p, i) => desenhar(p, imagens, emojis, i + 1, partes.length));

  const falhas = [...new Set(jogos.flatMap(j => [j.logoMandante && !imagens.get(j)[0] && j.mandante,
    j.logoVisitante && !imagens.get(j)[1] && j.visitante]).filter(Boolean))];
  const avisos = [falhas.length ? 'Escudos trocados por iniciais: ' + falhas.join(', ') : 'Imagem pronta.'];
  if (telas.some(t => t.height > MAXIMA)) avisos.push('Muitos jogos: a imagem ficou alta e o texto pode ficar pequeno. Considere gerar por esporte.');
  aviso.textContent = avisos.join(' ');

}

// Um botão por imagem: o navegador costuma bloquear o segundo download do mesmo clique
function criarBotao(tela, numero, total) {
  const b = document.createElement('button');
  b.textContent = total > 1 ? `Baixar parte ${numero}` : 'Baixar imagem';
  b.style.margin = '8px 0 24px';
  b.onclick = () => tela.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const sufixo = esporte ? '-' + normalizar(esporte).replace(/\s+/g, '-') : '';
    a.download = `agenda-${data}${sufixo}${total > 1 ? '-' + numero : ''}.png`;
    a.click();
  });
  const bloco = document.createElement('div');
  bloco.append(b);
  document.getElementById('imagens').append(bloco);
}
gerar().catch(() => aviso.textContent = 'Não foi possível gerar a agenda. Verifique a conexão e recarregue.');
