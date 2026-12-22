// Controla o aviso "há respostas não salvas" ao sair da ficha por qualquer caminho
// (links do cabeçalho, Sair, botão Voltar do tablet). A ficha liga e desliga a marca; quem sai pergunta.
let naoSalvo = false;

export function definirNaoSalvo(valor: boolean): void {
  naoSalvo = valor;
}

export function haNaoSalvo(): boolean {
  return naoSalvo;
}

// `confirmar` mostra a pergunta (no navegador, `window.confirm`). Devolve se pode sair.
export function podeSair(confirmar: (mensagem: string) => boolean): boolean {
  if (!naoSalvo) return true;
  return confirmar("Há respostas que ainda não foram salvas e elas serão perdidas se você sair agora. Sair mesmo assim?");
}
