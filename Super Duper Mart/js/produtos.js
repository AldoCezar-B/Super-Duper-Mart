import {
  carregarProdutosLocais,
  lerProdutosCsv,
  salvarProdutoLocal,
} from "./storage.js";

const form = document.querySelector("#produto-form");
const codigoInput = document.querySelector("#codigo");
const descricaoInput = document.querySelector("#descricao");
const unidadeInput = document.querySelector("#unidade");
const estoqueInput = document.querySelector("#estoque");
const valorUnitarioInput = document.querySelector("#valor-unitario");
const valorTotalOutput = document.querySelector("#valor-total");
const listaProdutos = document.querySelector("#product-list");
const contadorProdutos = document.querySelector("#product-count");
const statusForm = document.querySelector("#form-status");
const salvarButton = form?.querySelector('button[type="submit"]');

if (
  !form ||
  !codigoInput ||
  !descricaoInput ||
  !unidadeInput ||
  !estoqueInput ||
  !valorUnitarioInput ||
  !valorTotalOutput ||
  !listaProdutos ||
  !contadorProdutos ||
  !statusForm ||
  !salvarButton
) {
  throw new Error("Não foi possível inicializar o cadastro de produtos.");
}

let produtos = new Map();
let catalogoCarregado = false;

function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}

function formatarQuantidade(valor) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 3,
  }).format(valor);
}

function adicionarCelula(linha, texto) {
  const celula = document.createElement("td");
  celula.textContent = texto;
  linha.append(celula);
}

function renderizarProdutos() {
  listaProdutos.replaceChildren();

  const produtosOrdenados = Array.from(produtos.values()).sort((a, b) =>
    a.codigo.localeCompare(b.codigo, "pt-BR", { numeric: true }),
  );
  contadorProdutos.textContent = `${produtosOrdenados.length} produtos`;

  if (produtosOrdenados.length === 0) {
    const linha = document.createElement("tr");
    const celula = document.createElement("td");
    celula.className = "empty-list";
    celula.colSpan = 6;
    celula.textContent = "Nenhum produto cadastrado.";
    linha.append(celula);
    listaProdutos.append(linha);
    return;
  }

  for (const produto of produtosOrdenados) {
    const linha = document.createElement("tr");
    adicionarCelula(linha, produto.codigo);
    adicionarCelula(linha, produto.descricao);
    adicionarCelula(linha, produto.unidade);
    adicionarCelula(linha, formatarQuantidade(produto.estoque));
    adicionarCelula(linha, formatarMoeda(produto.valorUnitario));
    adicionarCelula(
      linha,
      formatarMoeda(produto.estoque * produto.valorUnitario),
    );
    listaProdutos.append(linha);
  }
}

function atualizarValorTotal() {
  const estoque = Number(estoqueInput.value);
  const valorUnitario = Number(valorUnitarioInput.value);
  const total =
    Number.isFinite(estoque) && Number.isFinite(valorUnitario)
      ? estoque * valorUnitario
      : 0;
  valorTotalOutput.textContent = formatarMoeda(total);
}

estoqueInput.addEventListener("input", atualizarValorTotal);
valorUnitarioInput.addEventListener("input", atualizarValorTotal);

form.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!catalogoCarregado) return;

  const produto = {
    codigo: codigoInput.value.trim(),
    descricao: descricaoInput.value.trim(),
    unidade: unidadeInput.value,
    estoque: Number(estoqueInput.value),
    valorUnitario: Number(valorUnitarioInput.value),
  };

  if (!produto.codigo || !produto.descricao) {
    statusForm.textContent = "Preencha o código e a descrição do produto.";
    return;
  }
  if (
    !Number.isFinite(produto.estoque) ||
    produto.estoque < 0 ||
    !Number.isFinite(produto.valorUnitario) ||
    produto.valorUnitario < 0
  ) {
    statusForm.textContent = "Informe estoque e preço válidos.";
    return;
  }
  if (produtos.has(produto.codigo)) {
    statusForm.textContent = `O código ${produto.codigo} já está cadastrado.`;
    codigoInput.focus();
    return;
  }

  try {
    salvarProdutoLocal(produto);
    produtos.set(produto.codigo, produto);
    renderizarProdutos();
    form.reset();
    valorTotalOutput.textContent = formatarMoeda(0);
    statusForm.textContent =
      "Produto cadastrado e disponível para consulta no PDV.";
    codigoInput.focus();
  } catch (erro) {
    console.error("Erro ao salvar o produto:", erro);
    statusForm.textContent =
      erro instanceof Error
        ? erro.message
        : "Não foi possível salvar o produto neste navegador.";
  }
});

async function carregarCatalogo() {
  salvarButton.disabled = true;
  statusForm.textContent = "Carregando catálogo...";

  try {
    const resposta = await fetch("Dados/produtos.csv");
    if (!resposta.ok) {
      throw new Error(`Falha ao carregar o CSV (HTTP ${resposta.status}).`);
    }

    const produtosCsv = lerProdutosCsv(await resposta.text());
    const produtosLocais = carregarProdutosLocais();
    produtos = new Map(
      produtosCsv.map((produto) => [produto.codigo, produto]),
    );

    for (const produto of produtosLocais) {
      if (produtos.has(produto.codigo)) {
        throw new Error(
          `O código ${produto.codigo} está duplicado entre o CSV e os produtos locais.`,
        );
      }
      produtos.set(produto.codigo, produto);
    }

    renderizarProdutos();
    catalogoCarregado = true;
    salvarButton.disabled = false;
    statusForm.textContent = "Catálogo carregado. Você pode cadastrar produtos.";
  } catch (erro) {
    console.error("Erro ao carregar o catálogo:", erro);
    statusForm.textContent =
      "Não foi possível carregar o catálogo. Abra a página por um servidor local.";
  }
}

carregarCatalogo();
