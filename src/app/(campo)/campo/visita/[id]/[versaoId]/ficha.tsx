"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Confirmacao } from "@/components/confirmacao";
import { Preenchimento } from "@/components/questionario/preenchimento";
import { createClient } from "@/lib/supabase/client";
import { concluirFicha, criarFicha, reabrirFicha, salvarFicha } from "@/lib/campo/repositorio";
import { criarSalvador, type EstadoSalvamento } from "@/lib/campo/salvamento";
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
    const fichaId = fichaInicial?.id ?? crypto.randomUUID();
    let criada = fichaInicial !== null;
    const gravar = async (respostas: Respostas) => {
      const sb = createClient();
      if (!criada) {
        await criarFicha(sb, { id: fichaId, visitaId, versaoId, respostas });
        criada = true;
      }
      await salvarFicha(sb, fichaId, respostas);
    };
    return {
      fichaId,
      gravar,
      jaCriada: () => criada,
      salvador: criarSalvador({ salvar: gravar, aoMudar: setEstado }),
    };
  });
  const salvador = motor.salvador;

  // Aviso do navegador ao fechar/recarregar com respostas não salvas.
  useEffect(() => {
    if (estado === "salvo") return;
    const aviso = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [estado]);

  async function voltar() {
    const ok = await salvador.salvarAgora();
    if (ok) router.push(`/campo/visita/${visitaId}`);
    else setConfirmandoSaida(true);
  }

  async function concluir(respostas: Respostas) {
    const ok = await salvador.salvarAgora();
    if (!ok) throw new Error("Não foi possível salvar as respostas. Verifique a conexão e tente de novo.");
    if (!motor.jaCriada()) await motor.gravar(respostas); // nada foi digitado ainda: cria a ficha com o cabeçalho
    await concluirFicha(createClient(), motor.fichaId);
    setStatusFicha("concluida");
  }

  async function reabrir() {
    await reabrirFicha(createClient(), motor.fichaId);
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
