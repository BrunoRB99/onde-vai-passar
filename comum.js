// Regras usadas pela página pública e pelo cartão do X
const esc = t => String(t || '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const normalizar = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const listaCanais = j => String(j.canais || '').split(',').map(c => c.trim()).filter(Boolean);
// O Brasil não tem horário de verão: Brasília é sempre UTC-3
const inicio = j => Date.parse(`${j.data}T${j.horario}:00-03:00`);
const amanhaStr = () => new Date(Date.parse(hojeStr() + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);

// ---------- Selos dos canais: [fundo, texto, urlDaLogo opcional] ----------
const MARCAS = {
  'sportv': ['#00843d'], 'espn': ['#cc0000'], 'cazetv': ['#ffd200', '#000'], 'prime video': ['#00a8e1', '#000'],
  'disney+': ['#113ccf'], 'max': ['#002be7'], 'paramount+': ['#0064ff'], 'globo': ['#0669de'], 'record': ['#0b3d91'],
  'sbt': ['#6b2fbf'], 'band': ['#00703c'], 'redetv!': ['#e4572e', '#000'], 'ge tv': ['#06aa48', '#000'],
  'nba league pass': ['#17408b'], 'nfl game pass': ['#013369'], 'youtube': ['#c00'], 'xsports': ['#222'], 'basquetpass': ['#f47b20', '#000']
};
function seloCanal(canal) {
  const nome = normalizar(canal);
  const chave = Object.keys(MARCAS).find(k => nome === k || nome.startsWith(k + ' '));
  const [fundo, cor = '#fff', logo] = MARCAS[chave] || ['#374151'];
  // Se a logo falhar, ela é removida e sobra o selo de texto
  const img = logo ? `<img src="${logo}" alt="" onerror="this.remove()">` : '';
  return `<span class="selo" style="background:${fundo};color:${cor}">${img}${esc(canal)}</span>`;
}

// ---------- Destaques ----------
// Pontos: +2 se passa em canal de grande alcance, +3 se o campeonato é de grande apelo.
// Entram os 5 de maior pontuação (> 0), exibidos por horário. Eles continuam na lista completa, com marca.
const CANAIS_POPULARES = /^(globo|record|sbt|band|cazetv|prime video|sportv|espn)\b/;
const GRANDE_APELO = /brasileir|libertadores|sul-?americana|copa do brasil|champions|mundial|copa do mundo|premier league|la ?liga|nba\b|nfl\b|superliga|liga das nacoes/;
function selecionarDestaques(jogos) {
  const pontos = j => (listaCanais(j).some(c => CANAIS_POPULARES.test(normalizar(c))) ? 2 : 0) +
    (GRANDE_APELO.test(normalizar(j.campeonato)) ? 3 : 0);
  return jogos.filter(j => pontos(j))
    .sort((a, b) => pontos(b) - pontos(a) || inicio(a) - inicio(b))
    .slice(0, 5).sort((a, b) => inicio(a) - inicio(b));
}

// ---------- Cabeçalho dos campeonatos: bandeira + bola ----------
const BOLAS = { 'futebol': '⚽', 'basquete': '🏀', 'futebol americano': '🏈', 'volei': '🏐' };
const bolaDoEsporte = esporte => BOLAS[normalizar(esporte)] || '';
function emojisDoGrupo(j) {
  const bandeira = String(j.bandeiraCampeonato || '').trim(), bola = bolaDoEsporte(j.esporte);
  return [bandeira !== bola && bandeira, bola].filter(Boolean);
}
// O Windows não desenha bandeiras em emoji (mostra letras): usa o desenho do Twemoji (CC-BY 4.0)
function urlEmoji(e) {
  if (!/\p{Regional_Indicator}|\u{1F3F4}/u.test(e)) return null; // só bandeiras; o resto usa o emoji do aparelho
  const codigo = [...e].map(c => c.codePointAt(0).toString(16)).filter(c => c !== 'fe0f').join('-');
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/${codigo}.png`;
}
