"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Confirmacao } from "@/components/confirmacao";
import { Preenchimento } from "@/components/questionario/preenchimento";
import { createClient } from "@/lib/supabase/client";
import { concluirFicha, criarFicha, reabrirFicha, salvarFicha } from "@/lib/campo/repositorio";
import { criarSalvador, type EstadoSalvamento } from "@/lib/campo/salvamento";
import { definirNaoSalvo } from "@/lib/campo/saida";
import type { Questionario, Respostas } from "@/lib/questionario/tipos";

// Liga o preenchimento ao servidor: cria a ficha na primeira gravação (id gerado aqui, uma vez), salva a cada passo
// e nunca diz "salvo" se o envio falhou. Respostas não salvas avisam antes de sair.
export function Ficha({
  visitaId,
  versaoId,
  titulo,
  definicao,
  fichaInicial,
  respostasIniciais,
  bloqueada,
}: {
  visitaId: string;
  versaoId: string;
  titulo: string;
  definicao: Questionario;
  fichaInicial: { id: string; status: "em_andamento" | "concluida" } | null;
  respostasIniciais: Respostas;
  bloqueada: boolean;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoSalvamento>("salvo");
  const [statusFicha, setStatusFicha] = useState<"em_andamento" | "concluida">(fichaInicial?.status ?? "em_andamento");
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

  // A ficha nasce na primeira gravação; depois de criada, só atualiza. Na criação o conteúdo é regravado
  // (se um envio anterior já criou a ficha e a resposta se perdeu, o conteúdo mais novo não pode ficar de fora).
  // Tudo isso vive num único objeto criado uma vez (a visita e a versão não mudam enquanto a tela está aberta).
  const [motor] = useState(() => {
    let fichaId = fichaInicial?.id ?? crypto.randomUUID();
    let criada = fichaInicial !== null;
    const gravar = async (respostas: Respostas) => {
      const sb = createClient();
      if (!criada) {
        // Se já existir uma ficha desta visita e versão com outro id (tela aberta duas vezes), passa a usar a existente.
        fichaId = await criarFicha(sb, { id: fichaId, visitaId, versaoId, respostas });
        criada = true;
      }
      await salvarFicha(sb, fichaId, respostas);
    };
    return {
      fichaId: () => fichaId,
      gravar,
      jaCriada: () => criada,
      salvador: criarSalvador({ salvar: gravar, aoMudar: setEstado }),
    };
  });
  const salvador = motor.salvador;

  // Respostas não salvas: avisa por qualquer caminho de saída (fechar, links do cabeçalho, Sair, botão Voltar do tablet)
  // e tenta salvar ao sair da tela, ao esconder a aba e quando a internet volta.
  useEffect(() => {
    definirNaoSalvo(estado !== "salvo");
    if (estado === "salvo") return;
    const aviso = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    // Botão/gesto Voltar do tablet: uma entrada de guarda no histórico segura a saída e pergunta.
    window.history.pushState(null, "", window.location.href);
    const aoVoltar = () => {
      window.history.pushState(null, "", window.location.href);
      void salvador.salvarAgora().then((ok) => {
        if (!ok) setConfirmandoSaida(true);
      });
    };
    window.addEventListener("beforeunload", aviso);
    window.addEventListener("popstate", aoVoltar);
    return () => {
      window.removeEventListener("beforeunload", aviso);
      window.removeEventListener("popstate", aoVoltar);
    };
  }, [estado, salvador]);

  useEffect(() => {
    const tentar = () => void salvador.salvarAgora();
    const aoEsconder = () => {
      if (document.visibilityState === "hidden") tentar();
    };
    window.addEventListener("online", tentar);
    document.addEventListener("visibilitychange", aoEsconder);
    return () => {
      window.removeEventListener("online", tentar);
      document.removeEventListener("visibilitychange", aoEsconder);
      definirNaoSalvo(false);
      tentar(); // saiu da tela: última tentativa de gravar o que ficou pendente
    };
  }, [salvador]);

  async function voltar() {
    const ok = await salvador.salvarAgora();
    if (ok) router.push(`/campo/visita/${visitaId}`);
    else setConfirmandoSaida(true);
  }

  async function concluir(respostas: Respostas) {
    const ok = await salvador.salvarAgora();
    if (!ok) throw new Error("Não foi possível salvar as respostas. Verifique a conexão e tente de novo.");
    if (!motor.jaCriada()) await motor.gravar(respostas); // nada foi digitado ainda: cria a ficha com o cabeçalho
    await concluirFicha(createClient(), motor.fichaId());
    setStatusFicha("concluida");
  }

  async function reabrir() {
    await reabrirFicha(createClient(), motor.fichaId());
    setStatusFicha("em_andamento");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void voltar()}
        className="flex min-h-12 w-fit cursor-pointer items-center text-base font-medium text-ink-soft hover:text-ink"
      >
        ← Voltar à visita
      </button>
      <h1 className="mb-6 mt-2 text-2xl font-bold">{titulo}</h1>
      <Preenchimento
        definicao={definicao}
        respostasIniciais={respostasIniciais}
        gravacao={{
          estado,
          statusFicha,
          bloqueada,
          aoMudar: (r) => salvador.agendar(r),
          aoAvancarSecao: () => void salvador.salvarAgora(),
          aoConcluir: concluir,
          aoReabrir: reabrir,
        }}
      />
      <Confirmacao
        aberta={confirmandoSaida}
        titulo="Sair sem salvar?"
        perigo
        textoConfirmar="Sair mesmo assim"
        aoConfirmar={() => router.push(`/campo/visita/${visitaId}`)}
        aoCancelar={() => setConfirmandoSaida(false)}
      >
        Há respostas que ainda não foram salvas e elas serão perdidas se você sair agora.
      </Confirmacao>
    </>
  );
}
