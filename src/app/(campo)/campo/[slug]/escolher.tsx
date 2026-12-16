"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CAMPO } from "@/components/campo";
import { createClient } from "@/lib/supabase/client";
import { semAcento } from "@/lib/texto";
import { situacaoNaEdicao, type SituacaoNaEdicao } from "@/lib/campo/regras";
import { juntarFazendas } from "@/lib/campo/fazendaNova";
import { buscarVisitasDaFazenda, iniciarVisita, retomarVisita, type Fazenda } from "@/lib/campo/repositorio";
import { FazendaNova } from "./fazenda-nova";
import { EscolhaModalidade, type Modalidade } from "./modalidade";

const MAXIMO_NA_LISTA = 30;
const BOTAO_PRINCIPAL =
  "min-h-14 cursor-pointer rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";
const BOTAO_SECUNDARIO =
  "min-h-14 cursor-pointer rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60";

export function Escolher({
  expedicaoNome,
  edicaoId,
  ano,
  tecnicoId,
  fazendas,
}: {
  expedicaoNome: string;
  edicaoId: string;
  ano: number;
  tecnicoId: string;
  fazendas: Fazenda[];
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [escolhida, setEscolhida] = useState<Fazenda | null>(null);
  const [situacao, setSituacao] = useState<SituacaoNaEdicao | "carregando" | null>(null);
  const [modalidade, setModalidade] = useState<Modalidade>("presencial");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [cadastrando, setCadastrando] = useState(false);
  // Fazendas cadastradas nesta sessão (a lista da página só é lida uma vez): assim aparecem na busca e no aviso de duplicata.
  const [cadastradas, setCadastradas] = useState<Fazenda[]>([]);
  const todas = useMemo(() => juntarFazendas(fazendas, cadastradas), [fazendas, cadastradas]);
  // Um id por tentativa: tocar duas vezes ou repetir depois de uma falha nunca cria outra visita.
  const idVisita = useRef<string | null>(null);
  // Ids da fazenda nova, guardados aqui (e não no formulário): cancelar e abrir de novo reaproveita a mesma tentativa,
  // então uma fazenda já gravada (com a resposta perdida) nunca é cadastrada duas vezes.
  const idsFazendaNova = useRef<{ fazenda: string; contato: string; visita: string } | null>(null);

  const termo = semAcento(busca.trim());
  const achadas = useMemo(() => {
    if (!termo) return [];
    return todas.filter((f) =>
      semAcento([f.codigo, f.nome, f.responsavel, f.cidade, f.uf].filter(Boolean).join(" ")).includes(termo),
    );
  }, [termo, todas]);

  async function escolher(f: Fazenda) {
    idVisita.current = null;
    setErro(null);
    setEscolhida(f);
    setSituacao("carregando");
    try {
      const visitas = await buscarVisitasDaFazenda(createClient(), f.id);
      setSituacao(situacaoNaEdicao(visitas, edicaoId, tecnicoId));
    } catch {
      setSituacao(null);
      setEscolhida(null);
      setErro("Não foi possível consultar as visitas desta fazenda. Verifique a conexão e tente de novo.");
    }
  }

  function voltar() {
    setEscolhida(null);
    setSituacao(null);
    setErro(null);
    idVisita.current = null;
  }

  async function iniciar() {
    if (!escolhida || ocupado) return;
    setErro(null);
    setOcupado(true);
    idVisita.current ??= crypto.randomUUID();
    try {
      await iniciarVisita(createClient(), { id: idVisita.current, propriedadeId: escolhida.id, edicaoId, modalidade, tecnicoId });
      router.push(`/campo/visita/${idVisita.current}`);
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Não foi possível iniciar a visita. Tente de novo.");
      setOcupado(false);
    }
  }

  async function retomar(visitaId: string) {
    if (ocupado) return;
    setErro(null);
    setOcupado(true);
    try {
      await retomarVisita(createClient(), visitaId);
      router.push(`/campo/visita/${visitaId}`);
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Não foi possível retomar a visita. Tente de novo.");
      setOcupado(false);
    }
  }

  if (cadastrando) {
    return (
      <FazendaNova
        edicaoId={edicaoId}
        tecnicoId={tecnicoId}
        fazendas={todas}
        aoCadastrada={(f) => setCadastradas((atual) => juntarFazendas(atual, [f]))}
        ids={idsFazendaNova}
        aoCancelar={() => setCadastrando(false)}
        aoUsarExistente={(f) => {
          setCadastrando(false);
          void escolher(f);
        }}
      />
    );
  }

  if (escolhida) {
    return (
      <section className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-semibold">
          <span className="text-brand-700">#{escolhida.codigo}</span> {escolhida.nome}
        </h2>
        <p className="mt-1 text-base text-ink-soft">{[escolhida.cidade, escolhida.uf].filter(Boolean).join("/") || "—"}</p>

        {situacao === "carregando" && <p className="mt-4 text-lg">Consultando as visitas desta fazenda...</p>}

        {situacao && situacao !== "carregando" && (
          <div className="mt-4 flex flex-col gap-4">
            {situacao.acao === "nova" && (
              <>
                <p className="text-lg">Nova visita na {expedicaoNome} {ano}. Como será a visita?</p>
                <EscolhaModalidade valor={modalidade} aoMudar={setModalidade} />
                <div>
                  <button type="button" className={BOTAO_PRINCIPAL} disabled={ocupado} onClick={iniciar}>
                    {ocupado ? "Iniciando..." : "Iniciar visita"}
                  </button>
                </div>
              </>
            )}
            {situacao.acao === "continuar" && (
              <>
                <p className="text-lg">Você já tem uma visita em andamento nesta fazenda.</p>
                <div>
                  <button type="button" className={BOTAO_PRINCIPAL} onClick={() => router.push(`/campo/visita/${situacao.visitaId}`)}>
                    Continuar visita
                  </button>
                </div>
              </>
            )}
            {situacao.acao === "retomar" && (
              <>
                <p className="text-lg">
                  Esta fazenda já consta como visitada em {expedicaoNome} {ano} (planilha). Os questionários serão ligados a essa visita.
                </p>
                <div>
                  <button type="button" className={BOTAO_PRINCIPAL} disabled={ocupado} onClick={() => retomar(situacao.visitaId)}>
                    {ocupado ? "Abrindo..." : "Preencher os questionários desta visita"}
                  </button>
                </div>
              </>
            )}
            {situacao.acao === "ocupada" && (
              <p className="text-lg">
                Esta visita já está sendo preenchida por {situacao.por ?? "outro técnico"}.
              </p>
            )}
            {situacao.acao === "concluida" && (
              <p className="text-lg">Esta fazenda já tem visita concluída nesta edição. Só o administrador pode corrigir.</p>
            )}
          </div>
        )}

        {erro && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
            {erro}
          </p>
        )}
        <div className="mt-6">
          <button type="button" className={BOTAO_SECUNDARIO} disabled={ocupado} onClick={voltar}>
            Escolher outra fazenda
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-lg font-semibold">
          Buscar fazenda
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, código ou cidade"
            className={CAMPO}
          />
        </label>
        <div>
          <button type="button" className={BOTAO_SECUNDARIO} onClick={() => setCadastrando(true)}>
            Fazenda nova
          </button>
        </div>
      </div>

      {erro && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}

      {!termo ? (
        <p className="mt-6 text-lg text-ink-soft">Digite o nome, o código ou a cidade da fazenda.</p>
      ) : achadas.length === 0 ? (
        <p className="mt-6 text-lg text-ink-soft">Nenhuma fazenda encontrada. Se for nova, toque em “Fazenda nova”.</p>
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {achadas.slice(0, MAXIMO_NA_LISTA).map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => void escolher(f)}
                  className="flex min-h-14 w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-line bg-white px-5 py-3 text-left hover:border-brand-600"
                >
                  <span className="w-16 text-lg font-semibold text-brand-700">#{f.codigo}</span>
                  <span className="min-w-40 flex-1 text-lg font-semibold">{f.nome}</span>
                  <span className="text-base text-ink-soft">{[f.cidade, f.uf].filter(Boolean).join("/") || "—"}</span>
                </button>
              </li>
            ))}
          </ul>
          {achadas.length > MAXIMO_NA_LISTA && (
            <p className="mt-3 text-base text-ink-soft">
              Mostrando {MAXIMO_NA_LISTA} de {achadas.length}. Digite mais letras para refinar.
            </p>
          )}
        </>
      )}
    </>
  );
}
