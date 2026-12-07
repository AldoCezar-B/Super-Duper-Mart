function dataHoraLocalAtual() {
  const agora = new Date();
  const offset = agora.getTimezoneOffset();
  const local = new Date(agora.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const valor = dataHoraLocalAtual();
document.getElementById("dataHora").value = valor;
document.getElementById("dataHoraCupom").value = valor;

atualizar();
setInterval(atualizar, 60000);
