// Aceita "-21,123456" ou "-21.123456". Vazio -> null. Inválido -> NaN.
export function lerCoordenada(texto: string): number | null {
  const limpo = texto.trim().replace(",", ".");
  if (limpo === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return Number.NaN;
  return Number(limpo);
}

// Devolve a mensagem de erro, ou null se a localização está válida (ou vazia).
export function validarLocalizacao(lat: string, lng: string): string | null {
  const la = lerCoordenada(lat);
  const lo = lerCoordenada(lng);

  if ((la === null) !== (lo === null)) {
    return "Preencha a latitude e a longitude juntas, ou deixe as duas em branco.";
  }
  if (Number.isNaN(la) || Number.isNaN(lo)) {
    return "Latitude e longitude devem ser números, como -21.123456.";
  }
  if (la !== null && (la < -90 || la > 90)) {
    return "A latitude deve estar entre -90 e 90.";
  }
  if (lo !== null && (lo < -180 || lo > 180)) {
    return "A longitude deve estar entre -180 e 180.";
  }
  return null;
}

export function linkDoMapa(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function formatarCoordenada(n: number): string {
  return n.toFixed(6);
}
