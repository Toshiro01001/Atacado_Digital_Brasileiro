import { abrir, aoRegistrar, aoSalvar, aoMudarEmOutraAba, estaPersistindo } from './banco.js';
import * as carrinho from './carrinho.js';
import { telaCatalogo } from './telas/catalogo.js';
import { telaPedido, telaHistorico, telaDetalhePedido } from './telas/pedido.js';
import { telaGestor } from './telas/gestor.js';
import { telaConsole } from './telas/console.js';

const tela = document.getElementById('tela');
let trocouDeRota = false;

// Quando a mesma tela é redesenhada (remover item, trocar empresa, dar entrada),
// o elemento com foco some. Guardamos qual era para o teclado não voltar ao topo.
// Só vale para quem usa o teclado: com toque ou mouse nada muda, e o teclado do celular não abre sozinho.
let usandoTeclado = false;
window.addEventListener('keydown', () => { usandoTeclado = true; }, true);
window.addEventListener('pointerdown', () => { usandoTeclado = false; }, true);

function marcaDoFoco() {
  if (!usandoTeclado) return null;
  const e = document.activeElement;
  if (!e || e === document.body || !tela.contains(e)) return null;
  const tag = e.tagName.toLowerCase();
  return { id: e.id, tag, dados: JSON.stringify({ ...e.dataset }), texto: e.textContent.trim(), indice: [...tela.querySelectorAll(tag)].filter((el) => !el.disabled).indexOf(e) };
}

function devolverFoco(m) {
  if (!m || (document.activeElement && document.activeElement !== document.body)) return;
  const iguais = [...tela.querySelectorAll(m.tag)].filter((el) => !el.disabled);
  const unico = (lista) => (lista.length === 1 ? lista[0] : null);
  const candidatos = [
    m.id && document.getElementById(m.id),
    m.dados !== '{}' && unico(iguais.filter((el) => JSON.stringify({ ...el.dataset }) === m.dados)),
    m.texto && unico(iguais.filter((el) => el.textContent.trim() === m.texto)),
    iguais[Math.min(m.indice, iguais.length - 1)],
    tela.querySelector('h1'),
  ];
  for (const alvo of candidatos) {
    if (!alvo) continue;
    alvo.focus({ preventScroll: true });
    if (document.activeElement === alvo) return;
  }
}

function rotear() {
  const foco = trocouDeRota ? null : marcaDoFoco();
  const [, aba = 'catalogo', a, b] = window.location.hash.split('/');
  document.querySelectorAll('.abas a').forEach((l) => {
    if (l.dataset.aba === aba) l.setAttribute('aria-current', 'page');
    else l.removeAttribute('aria-current');
  });
  document.body.dataset.aba = aba;
  if (aba === 'pedido' && a && /^[0-9]+$/.test(a)) telaDetalhePedido(tela, Number(a), b === 'novo');
  else if (aba === 'pedido') telaPedido(tela, rotear);
  else if (aba === 'historico') telaHistorico(tela, rotear);
  else if (aba === 'gestor') telaGestor(tela, rotear);
  else if (aba === 'sql') telaConsole(tela);
  else telaCatalogo(tela, a ?? '');
  if (trocouDeRota) {
    window.scrollTo(0, 0);
    tela.querySelector('h1')?.focus({ preventScroll: true });
    trocouDeRota = false;
  } else {
    devolverFoco(foco);
  }
}

function atualizarContador() {
  const el = document.getElementById('contador-carrinho');
  const n = carrinho.quantidadeItens();
  el.textContent = n;
  el.hidden = n === 0;
}

function atualizarFita(c) {
  document.getElementById('fita-texto').textContent = c.sql;
  document.getElementById('fita-medida').textContent = `${c.ms.toFixed(1).replace('.', ',')} ms`;
}

function mostrarSalvamento(ok) {
  document.getElementById('estado-salvamento').textContent = ok
    ? 'Seus testes ficam salvos neste navegador, só neste aparelho.'
    : 'O navegador bloqueou o armazenamento: o que você fizer aqui vale só até fechar esta aba.';
}

async function iniciar() {
  aoRegistrar(atualizarFita);
  aoSalvar(mostrarSalvamento);
  carrinho.aoMudar(atualizarContador);
  atualizarContador();
  document.getElementById('abrir-como').addEventListener('click', () => document.getElementById('dialogo-como').showModal());
  document.getElementById('fita-sql').addEventListener('click', () => { window.location.hash = '#/sql'; });
  try {
    await abrir();
  } catch (erro) {
    console.warn(erro);
    document.getElementById('carregando').textContent = 'Não foi possível preparar a loja de exemplo neste navegador. Atualize a página ou tente um navegador mais recente, como Chrome, Firefox ou Safari atualizados.';
    return;
  }
  mostrarSalvamento(estaPersistindo());
  aoMudarEmOutraAba(rotear);
  window.addEventListener('hashchange', () => { trocouDeRota = true; rotear(); });
  rotear();
}

iniciar();
