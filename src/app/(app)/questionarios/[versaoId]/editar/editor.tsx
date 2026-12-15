"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Confirmacao } from "@/components/confirmacao";
import {
  adicionarSecao,
  conferirParaPublicar,
  renumerar,
  type Problema,
} from "@/lib/questionario/edicao";
import { mensagemDeErro, publicarVersao, salvarRascunho } from "@/lib/questionario/repositorio";
import type { Questionario } from "@/lib/questionario/tipos";
import { SecaoEditor } from "./secao-editor";

const PRINCIPAL =
  "min-h-12 cursor-pointer rounded-xl bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";
const SECUNDARIO =
  "min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60";

type Pergunta = "publicar" | "renumerar" | "sair";

const TEXTOS: Record<Pergunta, { titulo: string; texto: string; botao: string; perigo: boolean }> = {
  publicar: {
    titulo: "Publicar esta versão?",
    texto: "Depois de publicada, esta versão não pode mais ser alterada nem excluída.",
    botao: "Publicar",
    perigo: false,
  },
  renumerar: {
    titulo: "Renumerar as perguntas?",
    texto:
      "O número exibido de todas as perguntas será refeito (1.1, 1.2, 2.1...). Os códigos internos não mudam.",
    botao: "Renumerar",
    perigo: false,
  },
  sair: {
    titulo: "Sair sem salvar?",
    texto: "Há alterações que ainda não foram salvas. Se sair agora, elas serão perdidas.",
    botao: "Sair sem salvar",
    perigo: true,
  },
};

export function Editor({ versaoId, inicial }: { versaoId: string; inicial: Questionario }) {
  const router = useRouter();
  const [q, setQ] = useState(inicial);
  const [salvoJson, setSalvoJson] = useState(() => JSON.stringify(inicial));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);

  const sujo = useMemo(() => JSON.stringify(q) !== salvoJson, [q, salvoJson]);

  // Fechar ou recarregar a aba com alterações não salvas: o navegador pergunta antes.
  useEffect(() => {
    if (!sujo) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sujo]);

  async function executar(passo: () => Promise<void>) {
    setOcupado(true);
    try {
      await passo();
    } finally {
      setOcupado(false);
    }
  }

  async function salvar(): Promise<boolean> {
    setErro(null);
    setAviso(null);
    const enviado = q;
    try {
      await salvarRascunho(createClient(), versaoId, enviado);
      setSalvoJson(JSON.stringify(enviado));
      // O Next reaproveita a tela antiga ao usar o botão Voltar do navegador (ex.: depois de
      // "Testar"). Sem isto, o editor reabriria com o conteúdo de antes e o próximo Salvar
      // apagaria o que já foi salvo.
      router.refresh();
      return true;
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível salvar. Verifique a conexão e tente novamente."));
      return false;
    }
  }

  const aoSalvar = () =>
    executar(async () => {
      if (await salvar()) setAviso("Rascunho salvo.");
    });

  const aoTestar = () =>
    executar(async () => {
      if (await salvar()) router.push(`/questionarios/${versaoId}/testar`);
    });

  // Publicar: salva, confere o conteúdo e só então pede a confirmação.
  const aoPublicar = () =>
    executar(async () => {
      setProblemas([]);
      if (!(await salvar())) return;
      const achados = conferirParaPublicar(q);
      if (achados.length > 0) setProblemas(achados);
      else setPergunta("publicar");
    });

  const aoVoltar = () => (sujo ? setPergunta("sair") : router.push("/questionarios"));

  async function confirmar() {
    const qual = pergunta;
    setPergunta(null);
    if (qual === "renumerar") setQ(renumerar(q));
    if (qual === "sair") router.push("/questionarios");
    if (qual === "publicar") {
      await executar(async () => {
        try {
          await publicarVersao(createClient(), versaoId);
          router.push("/questionarios");
        } catch (e) {
          setErro(mensagemDeErro(e, "Não foi possível publicar. Tente novamente."));
        }
      });
    }
  }

  const textos = TEXTOS[pergunta ?? "publicar"];

  return (
    <div className="flex flex-col gap-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4">
        <button type="button" onClick={aoSalvar} disabled={ocupado} className={PRINCIPAL}>
          {ocupado ? "Aguarde..." : "Salvar"}
        </button>
        <button type="button" onClick={aoTestar} disabled={ocupado} className={SECUNDARIO}>
          Testar
        </button>
        <button type="button" onClick={() => setPergunta("renumerar")} disabled={ocupado} className={SECUNDARIO}>
          Renumerar
        </button>
        <button type="button" onClick={aoPublicar} disabled={ocupado} className={PRINCIPAL}>
          Publicar
        </button>
        <button type="button" onClick={aoVoltar} disabled={ocupado} className={SECUNDARIO}>
          Voltar
        </button>
        <p role="status" className="ml-auto text-base text-ink-soft">
          {sujo ? "Alterações não salvas" : "Tudo salvo"}
        </p>
      </div>

      {erro && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="rounded-xl bg-brand-100 px-4 py-3 text-base text-brand-800">
          {aviso}
        </p>
      )}
      {problemas.length > 0 && (
        <div role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          <p className="font-semibold">Não dá para publicar ainda. Corrija:</p>
          <ul className="mt-2 list-disc pl-6">
            {problemas.map((p, i) => (
              <li key={i}>{p.mensagem}</li>
            ))}
          </ul>
        </div>
      )}

      {q.secoes.map((s, i) => (
        <SecaoEditor key={s.id} secao={s} indice={i} total={q.secoes.length} q={q} aoMudar={setQ} />
      ))}

      <div>
        <button type="button" onClick={() => setQ(adicionarSecao(q).q)} className={SECUNDARIO}>
          Adicionar seção
        </button>
      </div>

      <Confirmacao
        aberta={pergunta !== null}
        titulo={textos.titulo}
        textoConfirmar={textos.botao}
        perigo={textos.perigo}
        aoConfirmar={confirmar}
        aoCancelar={() => setPergunta(null)}
      >
        {textos.texto}
      </Confirmacao>
    </div>
  );
}
