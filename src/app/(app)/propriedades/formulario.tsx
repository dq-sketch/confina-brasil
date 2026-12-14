"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { UFS } from "@/lib/ufs";
import type { Propriedade, PropriedadeEditavel } from "@/lib/tipos";
import {
  formatarCoordenada,
  lerCoordenada,
  linkDoMapa,
  validarLocalizacao,
} from "@/lib/localizacao";

const CAMPO =
  "min-h-14 rounded-xl border border-line bg-white px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600 disabled:bg-surface disabled:text-ink-soft";

type Valores = Record<keyof PropriedadeEditavel, string>;

function valoresIniciais(p?: Propriedade): Valores {
  return {
    nome: p?.nome ?? "",
    responsavel: p?.responsavel ?? "",
    telefone: p?.telefone ?? "",
    celular: p?.celular ?? "",
    email: p?.email ?? "",
    cidade: p?.cidade ?? "",
    uf: p?.uf ?? "",
    latitude: p?.latitude != null ? String(p.latitude) : "",
    longitude: p?.longitude != null ? String(p.longitude) : "",
    observacoes: p?.observacoes ?? "",
  };
}

// Texto vazio vira "nada" no banco.
function paraBanco(v: Valores): PropriedadeEditavel {
  const limpo = (s: string) => (s.trim() === "" ? null : s.trim());
  return {
    nome: v.nome.trim(),
    responsavel: limpo(v.responsavel),
    telefone: limpo(v.telefone),
    celular: limpo(v.celular),
    email: limpo(v.email),
    cidade: limpo(v.cidade),
    uf: limpo(v.uf),
    latitude: lerCoordenada(v.latitude),
    longitude: lerCoordenada(v.longitude),
    observacoes: limpo(v.observacoes),
  };
}

export function FormularioPropriedade({
  propriedade,
  podeEditar = true,
}: {
  propriedade?: Propriedade;
  podeEditar?: boolean;
}) {
  const router = useRouter();
  const [valores, setValores] = useState<Valores>(valoresIniciais(propriedade));
  const [salvando, setSalvando] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [cadastrada, setCadastrada] = useState<number | null>(null);

  function mudar(campo: keyof Valores, valor: string) {
    setValores((atual) => ({ ...atual, [campo]: valor }));
    setAviso(null);
  }

  function usarLocalizacaoDoTablet() {
    setErro(null);
    setAviso(null);
    if (!navigator.geolocation) {
      setErro("Este aparelho não oferece localização. Digite as coordenadas.");
      return;
    }
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setValores((atual) => ({
          ...atual,
          latitude: formatarCoordenada(pos.coords.latitude),
          longitude: formatarCoordenada(pos.coords.longitude),
        }));
        setBuscandoGps(false);
      },
      (falha) => {
        setErro(
          falha.code === falha.PERMISSION_DENIED
            ? "A localização está bloqueada. Permita o acesso à localização no navegador e tente de novo."
            : "Não foi possível obter a localização. Vá para um local aberto e tente de novo.",
        );
        setBuscandoGps(false);
      },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    );
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setAviso(null);

    const erroLocalizacao = validarLocalizacao(valores.latitude, valores.longitude);
    if (erroLocalizacao) {
      setErro(erroLocalizacao);
      return;
    }

    setSalvando(true);

    try {
      const supabase = createClient();
      const dados = paraBanco(valores);

      if (propriedade) {
        const { error } = await supabase
          .from("propriedades")
          .update(dados)
          .eq("id", propriedade.id);
        if (error) throw error;
        setAviso("Alterações salvas.");
        router.refresh();
      } else {
        const { data, error } = await supabase
          .from("propriedades")
          .insert({ id: crypto.randomUUID(), ...dados })
          .select("codigo")
          .single();
        if (error) throw error;
        setCadastrada(data.codigo as number);
        router.refresh();
      }
    } catch (e) {
      const codigo = (e as { code?: string } | null)?.code;
      setErro(
        codigo === "42501"
          ? "Você não tem permissão para alterar esta propriedade."
          : "Não foi possível salvar. Verifique a conexão e tente novamente.",
      );
    } finally {
      setSalvando(false);
    }
  }

  if (cadastrada !== null) {
    return (
      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-2xl font-bold text-brand-700">
          Propriedade cadastrada
        </h2>
        <p className="mt-2 text-lg">
          {valores.nome.trim()} recebeu o código <strong>#{cadastrada}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/propriedades"
            className="flex min-h-14 items-center rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800"
          >
            Ver propriedades
          </Link>
          <button
            type="button"
            onClick={() => {
              setValores(valoresIniciais());
              setCadastrada(null);
            }}
            className="min-h-14 cursor-pointer rounded-xl border border-brand-700 bg-white px-6 text-lg font-semibold text-brand-700 hover:bg-brand-50"
          >
            Cadastrar outra
          </button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={salvar}
      className="grid gap-5 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2"
    >
      <label className="flex flex-col gap-2 text-lg font-medium sm:col-span-2">
        Nome da propriedade / confinamento *
        <input
          required
          disabled={!podeEditar}
          value={valores.nome}
          onChange={(e) => mudar("nome", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium sm:col-span-2">
        Responsável (tomador de decisão)
        <input
          disabled={!podeEditar}
          value={valores.responsavel}
          onChange={(e) => mudar("responsavel", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium">
        Telefone fixo
        <input
          type="tel"
          inputMode="tel"
          disabled={!podeEditar}
          value={valores.telefone}
          onChange={(e) => mudar("telefone", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium">
        Celular
        <input
          type="tel"
          inputMode="tel"
          disabled={!podeEditar}
          value={valores.celular}
          onChange={(e) => mudar("celular", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium sm:col-span-2">
        E-mail
        <input
          type="email"
          disabled={!podeEditar}
          value={valores.email}
          onChange={(e) => mudar("email", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium">
        Cidade
        <input
          disabled={!podeEditar}
          value={valores.cidade}
          onChange={(e) => mudar("cidade", e.target.value)}
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium">
        UF
        <select
          disabled={!podeEditar}
          value={valores.uf}
          onChange={(e) => mudar("uf", e.target.value)}
          className={CAMPO}
        >
          <option value="">Selecione</option>
          {UFS.map((uf) => (
            <option key={uf} value={uf}>
              {uf}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-medium">Localização da propriedade</legend>

        {podeEditar && (
          <div className="flex flex-col gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={usarLocalizacaoDoTablet}
              disabled={buscandoGps}
              className="min-h-14 cursor-pointer self-start rounded-xl border border-brand-700 bg-white px-6 text-lg font-semibold text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {buscandoGps ? "Obtendo localização..." : "Usar a localização do tablet"}
            </button>
            <p className="text-base text-ink-soft">
              O GPS funciona sem internet. Fique no local da sede, em área
              aberta, e aguarde alguns segundos.
            </p>
          </div>
        )}

        <label className="flex flex-col gap-2 text-lg font-medium">
          Latitude
          <input
            inputMode="decimal"
            placeholder="-21.123456"
            disabled={!podeEditar}
            value={valores.latitude}
            onChange={(e) => mudar("latitude", e.target.value)}
            className={CAMPO}
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-medium">
          Longitude
          <input
            inputMode="decimal"
            placeholder="-47.123456"
            disabled={!podeEditar}
            value={valores.longitude}
            onChange={(e) => mudar("longitude", e.target.value)}
            className={CAMPO}
          />
        </label>

        {(() => {
          const la = lerCoordenada(valores.latitude);
          const lo = lerCoordenada(valores.longitude);
          const valido = !validarLocalizacao(valores.latitude, valores.longitude);
          return la !== null && lo !== null && valido ? (
            <a
              href={linkDoMapa(la, lo)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg font-medium text-brand-700 underline sm:col-span-2"
            >
              Ver no mapa (precisa de internet)
            </a>
          ) : null;
        })()}
      </fieldset>

      <label className="flex flex-col gap-2 text-lg font-medium sm:col-span-2">
        Observações
        <textarea
          rows={3}
          disabled={!podeEditar}
          value={valores.observacoes}
          onChange={(e) => mudar("observacoes", e.target.value)}
          className={`${CAMPO} py-3`}
        />
      </label>

      {!podeEditar && (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-base text-ink-soft sm:col-span-2">
          Somente quem cadastrou esta propriedade, ou o administrador, pode
          alterar os dados.
        </p>
      )}

      {erro && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger sm:col-span-2"
        >
          {erro}
        </p>
      )}

      {aviso && (
        <p
          role="status"
          className="rounded-xl bg-brand-100 px-4 py-3 text-base text-brand-800 sm:col-span-2"
        >
          {aviso}
        </p>
      )}

      <div className="flex flex-wrap gap-3 sm:col-span-2">
        {podeEditar && (
          <button
            type="submit"
            disabled={salvando}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {salvando ? "Salvando..." : propriedade ? "Salvar alterações" : "Cadastrar"}
          </button>
        )}
        <Link
          href="/propriedades"
          className="flex min-h-14 items-center rounded-xl border border-line bg-white px-6 text-lg font-medium hover:border-brand-600"
        >
          Voltar
        </Link>
      </div>
    </form>
  );
}
