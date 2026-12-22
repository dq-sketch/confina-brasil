// Salvador de respostas: junta várias digitações num envio só e nunca diz "salvo" se o último envio falhou.
import type { Respostas } from "../questionario/tipos.ts";

export type EstadoSalvamento = "salvo" | "salvando" | "pendente" | "falhou";

export function criarSalvador(opcoes: {
  salvar: (r: Respostas) => Promise<void>;
  espera?: number; // ms sem digitar até enviar (padrão 1500)
  aoMudar?: (e: EstadoSalvamento) => void;
  agendar?: (fn: () => void, ms: number) => unknown;
  cancelar?: (id: unknown) => void;
}): { agendar(r: Respostas): void; salvarAgora(): Promise<boolean>; estado(): EstadoSalvamento } {
  const espera = opcoes.espera ?? 1500;
  const programar = opcoes.agendar ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const desprogramar = opcoes.cancelar ?? ((id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>));

  let estado: EstadoSalvamento = "salvo";
  let pendente: Respostas | null = null;
  let timer: unknown = null;
  let rodando: Promise<boolean> | null = null;

  const mudar = (e: EstadoSalvamento) => {
    if (e === estado) return;
    estado = e;
    opcoes.aoMudar?.(e);
  };

  // Envia o que está pendente, repetindo enquanto o técnico continuar digitando durante o envio.
  async function enviar(): Promise<boolean> {
    let ok = true;
    while (pendente !== null) {
      const valor = pendente;
      mudar("salvando");
      try {
        await opcoes.salvar(valor);
        if (pendente === valor) pendente = null; // se chegou valor mais novo, continua no laço
      } catch {
        ok = false;
        mudar("falhou"); // o valor continua pendente: nada se perde
        break;
      }
    }
    if (ok) mudar("salvo");
    return ok;
  }

  async function descarregar(): Promise<boolean> {
    if (rodando) {
      await rodando;
      return estado === "salvo";
    }
    rodando = enviar();
    try {
      return await rodando;
    } finally {
      rodando = null;
    }
  }

  return {
    agendar(r) {
      pendente = r;
      if (timer !== null) desprogramar(timer);
      if (estado !== "salvando") mudar("pendente");
      timer = programar(() => {
        timer = null;
        void descarregar();
      }, espera);
    },
    async salvarAgora() {
      if (timer !== null) {
        desprogramar(timer);
        timer = null;
      }
      return descarregar();
    },
    estado: () => estado,
  };
}
