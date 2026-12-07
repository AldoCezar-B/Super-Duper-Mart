const STORAGE_KEY = "mercadinho-produtos-v1";

function parseNumero(texto) {
  const valor = String(texto).trim();
  if (!valor) return Number.NaN;

  const normalizado = valor.includes(",")
    ? valor.replace(/\./g, "").replace(",", ".")
    : valor;
  return Number(normalizado);
}

export function lerProdutosCsv(texto) {
  const linhas = texto.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const cabecalhos = linhas
    .shift()
    .split(";")
    .map((campo) => campo.trim().toLowerCase());
  const colunas = {
    codigo: cabecalhos.indexOf("cod"),
    descricao: cabecalhos.indexOf("descricao"),
    unidade: cabecalhos.indexOf("un"),
    estoque: cabecalhos.indexOf("qtd"),
    valorUnitario: cabecalhos.indexOf("vl_unit"),
  };

  if (Object.values(colunas).some((indice) => indice < 0)) {
    throw new Error(
      "O CSV deve conter as colunas cod, Descricao, un, qtd e vl_unit.",
    );
  }

  const produtos = [];
  const codigos = new Set();
  for (const [indice, linha] of linhas.entries()) {
    if (!linha.trim()) continue;

    const campos = linha.split(";").map((campo) => campo.trim());
    const codigo = campos[colunas.codigo];
    const descricao = campos[colunas.descricao];
    const unidade = campos[colunas.unidade];
    const estoque = parseNumero(campos[colunas.estoque]);
    const valorUnitario = parseNumero(campos[colunas.valorUnitario]);

    if (!codigo || !descricao || !unidade) {
      throw new Error(`Dados incompletos na linha ${indice + 2} do CSV.`);
    }
    if (!Number.isFinite(estoque) || estoque < 0) {
      throw new Error(`Estoque inválido na linha ${indice + 2} do CSV.`);
    }
    if (!Number.isFinite(valorUnitario) || valorUnitario < 0) {
      throw new Error(`Valor unitário inválido na linha ${indice + 2} do CSV.`);
    }
    if (codigos.has(codigo)) {
      throw new Error(`Código de produto duplicado no CSV: ${codigo}.`);
    }

    codigos.add(codigo);
    produtos.push({ codigo, descricao, unidade, estoque, valorUnitario });
  }

  return produtos;
}

export function carregarProdutosLocais() {
  const dados = localStorage.getItem(STORAGE_KEY);
  if (dados === null) return [];

  const produtos = JSON.parse(dados);
  if (!Array.isArray(produtos)) {
    throw new Error("Os produtos salvos localmente estão em formato inválido.");
  }

  return produtos.map((produto) => {
    if (
      !produto ||
      typeof produto.codigo !== "string" ||
      typeof produto.descricao !== "string" ||
      typeof produto.unidade !== "string" ||
      !Number.isFinite(produto.estoque) ||
      produto.estoque < 0 ||
      !Number.isFinite(produto.valorUnitario) ||
      produto.valorUnitario < 0
    ) {
      throw new Error("Um produto salvo localmente contém dados inválidos.");
    }

    return produto;
  });
}

export function salvarProdutoLocal(produto) {
  const produtos = carregarProdutosLocais();
  if (produtos.some((item) => item.codigo === produto.codigo)) {
    throw new Error(`O código ${produto.codigo} já está cadastrado.`);
  }

  produtos.push(produto);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(produtos));
}
