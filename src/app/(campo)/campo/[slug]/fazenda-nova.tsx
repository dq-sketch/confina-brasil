"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CAMPO } from "@/components/campo";
import { createClient } from "@/lib/supabase/client";
import { possiveisDuplicadas, validarFazendaNova, type DadosFazendaNova } from "@/lib/campo/fazendaNova";
import { cadastrarFazendaNova, iniciarVisita, type Fazenda } from "@/lib/campo/repositorio";
import { EscolhaModalidade, type Modalidade } from "./modalidade";

const VAZIO: DadosFazendaNova = { nome: "", cidade: "", uf: "", contatoNome: "", contatoCelular: "" };
const BOTAO_PRINCIPAL =
  "min-h-14 cursor-pointer rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";
const BOTAO_SECUNDARIO =
  "min-h-14 cursor-pointer rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60";

type IdsDaTentativa = { fazenda: string; contato: string; visita: string };

export function FazendaNova({
  edicaoId,
  tecnicoId,
  fazendas,
  ids,
  aoCadastrada,
  aoCancelar,
  aoUsarExistente,
}: {
  edicaoId: string;
  tecnicoId: string;
  fazendas: Fazenda[];
  ids: { current: IdsDaTentativa | null };
  aoCadastrada: (f: Fazenda) => void;
  aoCancelar: () => void;
  aoUsarExistente: (f: Fazenda) => void;
}) {
  const router = useRouter();
  const [dados, setDados] = useState<DadosFazendaNova>(VAZIO);
  const [modalidade, setModalidade] = useState<Modalidade>("presencial");
  const [erros, setErros] = useState<Partial<Record<keyof DadosFazendaNova, string>>>({});
  const [duplicadas, setDuplicadas] = useState<Fazenda[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  function mudar(campo: keyof DadosFazendaNova, valor: string) {
    setDados((d) => ({ ...d, [campo]: valor }));
    setDuplicadas([]);
  }

  async function cadastrar(confirmouQueEOutra: boolean) {
    const r = validarFazendaNova(dados);
    if (!r.ok) {
      setErros(r.erros);
      return;
    }
    setErros({});
    if (!confirmouQueEOutra) {
      const parecidas = possiveisDuplicadas(r.dados.nome, fazendas);
      if (parecidas.length > 0) {
        setDuplicadas(parecidas);
        return;
      }
    }
    if (ocupado) return;
    setErro(null);
    setOcupado(true);
    ids.current ??= { fazenda: crypto.randomUUID(), contato: crypto.randomUUID(), visita: crypto.randomUUID() };
    const sb = createClient();
    let codigo: number;
    try {
      codigo = await cadastrarFazendaNova(sb, { id: ids.current.fazenda, contatoId: ids.current.contato, ...r.dados });
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Não foi possível cadastrar a fazenda. Tente de novo.");
      setOcupado(false);
      return;
    }
    // A fazenda já existe no servidor: entra na busca e no aviso de duplicata mesmo que a visita falhe em seguida.
    aoCadastrada({
      id: ids.current.fazenda,
      codigo,
      nome: r.dados.nome,
      cidade: r.dados.cidade || null,
      uf: r.dados.uf || null,
      responsavel: r.dados.contatoNome,
    });
    try {
      await iniciarVisita(sb, { id: ids.current.visita, propriedadeId: ids.current.fazenda, edicaoId, modalidade, tecnicoId });
      router.push(`/campo/visita/${ids.current.visita}`);
    } catch {
      setErro(
        `Fazenda cadastrada (código ${codigo}), mas não foi possível iniciar a visita. Toque em “Tentar de novo”: nada será duplicado.`,
      );
      setOcupado(false);
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    void cadastrar(false);
  }

  const campo = (rotulo: string, chave: keyof DadosFazendaNova, opcoes: { obrigatorio?: boolean; tipo?: string; ajuda?: string } = {}) => (
    <label className="flex flex-col gap-2 text-lg font-semibold">
      {rotulo}
      {opcoes.obrigatorio ? " *" : ""}
      <input
        type={opcoes.tipo ?? "text"}
        value={dados[chave]}
        onChange={(e) => mudar(chave, e.target.value)}
        className={CAMPO}
        aria-invalid={erros[chave] ? true : undefined}
      />
      {opcoes.ajuda && <span className="text-base font-normal text-ink-soft">{opcoes.ajuda}</span>}
      {erros[chave] && <span className="text-base font-normal text-danger">{erros[chave]}</span>}
    </label>
  );

  return (
    <form onSubmit={enviar} className="mt-6 flex flex-col gap-5 rounded-2xl border border-line bg-white p-6">
      <h2 className="text-xl font-semibold">Fazenda nova</h2>
      {campo("Nome da fazenda", "nome", { obrigatorio: true })}
      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        {campo("Cidade", "cidade")}
        {campo("UF", "uf", { ajuda: "Ex.: SP" })}
      </div>
      {campo("Nome do contato", "contatoNome", { obrigatorio: true })}
      {campo("Celular do contato", "contatoCelular", { tipo: "tel" })}
      <div className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Como será a visita?</span>
        <EscolhaModalidade valor={modalidade} aoMudar={setModalidade} />
      </div>

      {duplicadas.length > 0 && (
        <div role="alert" className="rounded-xl border border-brand-600 bg-brand-50 px-4 py-4 text-base">
          <p className="font-semibold">Já existe uma fazenda parecida. É outra?</p>
          <ul className="mt-3 flex flex-col gap-2">
            {duplicadas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  #{f.codigo} {f.nome}
                  {f.cidade ? ` — ${f.cidade}` : ""}
                </span>
                <button type="button" className={BOTAO_SECUNDARIO} onClick={() => aoUsarExistente(f)}>
                  Usar a existente
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <button type="button" className={BOTAO_PRINCIPAL} disabled={ocupado} onClick={() => void cadastrar(true)}>
              É outra, cadastrar
            </button>
          </div>
        </div>
      )}

      {erro && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className={BOTAO_PRINCIPAL} disabled={ocupado}>
          {ocupado ? "Cadastrando..." : erro?.startsWith("Fazenda cadastrada") ? "Tentar de novo" : "Cadastrar e iniciar visita"}
        </button>
        <button type="button" className={BOTAO_SECUNDARIO} disabled={ocupado} onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
