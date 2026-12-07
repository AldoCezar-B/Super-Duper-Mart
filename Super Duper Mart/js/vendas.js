import { carregarProdutosLocais, lerProdutosCsv } from "./storage.js";

const codigoInput = document.querySelector(".prod-input");
const descricaoDisplay = document.querySelector(".desc-produto");
const quantidadeInput = document.querySelector(".qtd");
const valorUnitarioInput = document.querySelector(".val-uni input");
const valorTotalInput = document.querySelector(".valor-total-produto");
const subtotalInput = document.querySelector(".sub-total input");
const valorPagarInput = document.querySelector(".pagar input");
const adicionarButton = document.querySelector(".adicionar-produto");
const avisoDisplay = document.querySelector(".aviso-span");
const corpoCupom = document.querySelector(".cupon-fiscal tbody");

if (
  !codigoInput ||
  !descricaoDisplay ||
  !quantidadeInput ||
  !valorUnitarioInput ||
  !valorTotalInput ||
  !subtotalInput ||
  !valorPagarInput ||
  !adicionarButton ||
  !avisoDisplay ||
  !corpoCupom
) {
  throw new Error("Não foi possível inicializar a tela de vendas.");
}

let produtos = new Map();
let produtoSelecionado = null;

function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}

function criarCelula(texto, alinhamento, classe) {
  const celula = document.createElement("td");
  if (classe) celula.className = classe;

  const paragrafo = document.createElement("p");
  paragrafo.className = alinhamento;
  paragrafo.textContent = texto;
  celula.append(paragrafo);

  return celula;
}

function atualizarTotalProduto() {
  if (!produtoSelecionado) return;

  const quantidade = Number(quantidadeInput.value);
  const total =
    quantidade > 0 ? produtoSelecionado.valorUnitario * quantidade : 0;
  valorTotalInput.value = total.toFixed(2);
}

function limparProdutoSelecionado() {
  produtoSelecionado = null;
  adicionarButton.disabled = true;
  descricaoDisplay.textContent = "";
  valorUnitarioInput.value = "";
  valorTotalInput.value = "";
}

function buscarProduto() {
  const codigo = codigoInput.value.trim();
  limparProdutoSelecionado();

  if (!codigo) {
    avisoDisplay.textContent = "Digite o código do produto.";
    return;
  }

  const produto = produtos.get(codigo);
  if (!produto) {
    avisoDisplay.textContent = `Produto não encontrado: ${codigo}`;
    return;
  }

  produtoSelecionado = produto;
  descricaoDisplay.textContent = produto.descricao;
  valorUnitarioInput.value = produto.valorUnitario.toFixed(2);
  quantidadeInput.value = "1";
  atualizarTotalProduto();
  adicionarButton.disabled = false;
  avisoDisplay.textContent =
    "Produto encontrado. Confira a quantidade e adicione ao cupom.";
  quantidadeInput.focus();
}

function adicionarProdutoAoCupom() {
  if (!produtoSelecionado) return;

  const quantidade = Number(quantidadeInput.value);
  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    avisoDisplay.textContent = "Informe uma quantidade maior que zero.";
    quantidadeInput.focus();
    return;
  }

  const valorTotal = Number(
    (produtoSelecionado.valorUnitario * quantidade).toFixed(2),
  );
  const novaLinha = document.createElement("tr");
  novaLinha.dataset.total = valorTotal.toFixed(2);
  novaLinha.append(
    criarCelula(produtoSelecionado.codigo, "cent"),
    criarCelula(produtoSelecionado.descricao, "esq", "desc"),
    criarCelula(produtoSelecionado.unidade, "cent"),
    criarCelula(String(quantidade), "cent"),
    criarCelula(formatarMoeda(produtoSelecionado.valorUnitario), "dir"),
    criarCelula(formatarMoeda(valorTotal), "dir"),
  );
  corpoCupom.append(novaLinha);

  const subtotal = Array.from(corpoCupom.rows).reduce(
    (soma, linha) => soma + Number(linha.dataset.total || 0),
    0,
  );
  subtotalInput.value = subtotal.toFixed(2);
  valorPagarInput.value = subtotal.toFixed(2);
  avisoDisplay.textContent = "Produto adicionado ao cupom.";

  limparProdutoSelecionado();
  codigoInput.value = "";
  quantidadeInput.value = "";
  codigoInput.focus();
}

codigoInput.addEventListener("keydown", (evento) => {
  if (evento.key !== "Enter") return;
  evento.preventDefault();
  buscarProduto();
});

codigoInput.addEventListener("input", () => {
  if (produtoSelecionado?.codigo === codigoInput.value.trim()) return;
  limparProdutoSelecionado();
});

quantidadeInput.addEventListener("input", atualizarTotalProduto);
quantidadeInput.addEventListener("keydown", (evento) => {
  if (evento.key !== "Enter") return;
  evento.preventDefault();
  adicionarProdutoAoCupom();
});
adicionarButton.addEventListener("click", adicionarProdutoAoCupom);

async function carregarProdutos() {
  codigoInput.disabled = true;
  avisoDisplay.textContent = "Carregando catálogo de produtos...";

  try {
    const resposta = await fetch("Dados/produtos.csv");
    if (!resposta.ok) {
      throw new Error(`Falha ao carregar o CSV (HTTP ${resposta.status}).`);
    }

    const produtosCsv = lerProdutosCsv(await resposta.text());
    const produtosLocais = carregarProdutosLocais();
    const catalogo = new Map(
      produtosCsv.map((produto) => [produto.codigo, produto]),
    );

    for (const produto of produtosLocais) {
      if (catalogo.has(produto.codigo)) {
        throw new Error(
          `O código ${produto.codigo} está duplicado entre o CSV e os produtos locais.`,
        );
      }
      catalogo.set(produto.codigo, produto);
    }

    produtos = catalogo;
    codigoInput.disabled = false;
    avisoDisplay.textContent = `Catálogo carregado: ${produtos.size} produtos.`;
  } catch (erro) {
    console.error("Erro ao carregar o catálogo de produtos:", erro);
    avisoDisplay.textContent =
      "Não foi possível carregar produtos.csv. Abra o sistema por um servidor local.";
  }
}

carregarProdutos();
