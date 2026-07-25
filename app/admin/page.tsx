"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Edit3,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Confirmacao = {
  id: number;
  status: "yes" | "no";
  quantidade: number;
  nomes: string[];
  criado_em: string;
};

type FormEdicao = {
  status: "yes" | "no";
  quantidade: number;
  nomes: string[];
};

export default function AdminPage() {
    const router = useRouter();

  const [confirmacoes, setConfirmacoes] = useState<Confirmacao[]>([]);

  const [autorizado, setAutorizado] = useState(false);
  const [pesquisa, setPesquisa] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [registroEditando, setRegistroEditando] =
    useState<Confirmacao | null>(null);
  const [registroExcluindo, setRegistroExcluindo] =
    useState<Confirmacao | null>(null);

  const [formEdicao, setFormEdicao] = useState<FormEdicao>({
    status: "yes",
    quantidade: 1,
    nomes: [""],
  });

  const buscarConfirmacoes = useCallback(async () => {
    setCarregando(true);

    const { data, error } = await supabase
      .from("confirmacoes")
      .select("*")
      .order("criado_em", { ascending: false });

    if (error) {
      console.error(error);
      alert("Não foi possível carregar as confirmações.");
      setCarregando(false);
      return;
    }

    setConfirmacoes((data as Confirmacao[]) ?? []);
    setCarregando(false);
  }, []);

  useEffect(() => {
  const adminLogado = localStorage.getItem("admin-logado");

  if (adminLogado !== "true") {
    router.replace("/login");
    return;
  }

  setAutorizado(true);
}, [router]);

  useEffect(() => {
    buscarConfirmacoes();

    const channel = supabase
      .channel("confirmacoes-admin")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "confirmacoes",
        },
        () => {
          buscarConfirmacoes();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [buscarConfirmacoes]);

  const confirmacoesFiltradas = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase();

    if (!termo) {
      return confirmacoes;
    }

    return confirmacoes.filter((confirmacao) => {
      const nomes = confirmacao.nomes.join(" ").toLowerCase();
      const status =
        confirmacao.status === "yes" ? "confirmado vai" : "não vai recusou";

      return nomes.includes(termo) || status.includes(termo);
    });
  }, [confirmacoes, pesquisa]);

  const totalPessoasConfirmadas = useMemo(() => {
    return confirmacoes
      .filter((confirmacao) => confirmacao.status === "yes")
      .reduce(
        (total, confirmacao) => total + Number(confirmacao.quantidade),
        0,
      );
  }, [confirmacoes]);

  const totalConfirmacoes = confirmacoes.filter(
    (confirmacao) => confirmacao.status === "yes",
  ).length;

  const totalRecusas = confirmacoes.filter(
    (confirmacao) => confirmacao.status === "no",
  ).length;

  function abrirEdicao(confirmacao: Confirmacao) {
    setRegistroEditando(confirmacao);

    setFormEdicao({
      status: confirmacao.status,
      quantidade: confirmacao.quantidade,
      nomes:
        confirmacao.nomes?.length > 0
          ? [...confirmacao.nomes]
          : [""],
    });
  }

  function alterarQuantidade(novaQuantidade: number) {
    const quantidadeSegura = Math.max(1, Math.min(20, novaQuantidade));

    setFormEdicao((formularioAtual) => ({
      ...formularioAtual,
      quantidade: quantidadeSegura,
      nomes: Array.from(
        { length: quantidadeSegura },
        (_, index) => formularioAtual.nomes[index] ?? "",
      ),
    }));
  }

  function alterarNome(index: number, valor: string) {
    setFormEdicao((formularioAtual) => ({
      ...formularioAtual,
      nomes: formularioAtual.nomes.map((nome, indiceAtual) =>
        indiceAtual === index ? valor : nome,
      ),
    }));
  }

  function alterarStatus(status: "yes" | "no") {
    if (status === "no") {
      setFormEdicao((formularioAtual) => ({
        ...formularioAtual,
        status: "no",
        quantidade: 1,
        nomes: [formularioAtual.nomes[0] ?? ""],
      }));

      return;
    }

    setFormEdicao((formularioAtual) => ({
      ...formularioAtual,
      status: "yes",
    }));
  }

  async function salvarEdicao() {
    if (!registroEditando) {
      return;
    }

    const nomesLimpos = formEdicao.nomes.map((nome) => nome.trim());

    if (nomesLimpos.some((nome) => !nome)) {
      alert("Preencha o nome de todas as pessoas.");
      return;
    }

    setSalvando(true);

    const { error } = await supabase
      .from("confirmacoes")
      .update({
        status: formEdicao.status,
        quantidade: formEdicao.status === "yes" ? formEdicao.quantidade : 1,
        nomes:
          formEdicao.status === "yes"
            ? nomesLimpos
            : [nomesLimpos[0]],
      })
      .eq("id", registroEditando.id);

    setSalvando(false);

    if (error) {
      console.error(error);
      alert("Não foi possível salvar as alterações.");
      return;
    }

    setRegistroEditando(null);
    await buscarConfirmacoes();
  }

  async function excluirConfirmacao() {
    if (!registroExcluindo) {
      return;
    }

    setSalvando(true);

    const { error } = await supabase
      .from("confirmacoes")
      .delete()
      .eq("id", registroExcluindo.id);

    setSalvando(false);

    if (error) {
      console.error(error);
      alert("Não foi possível excluir esta confirmação.");
      return;
    }

    setRegistroExcluindo(null);
    await buscarConfirmacoes();
  }

  function exportarExcel() {
    const cabecalho = [
      "ID",
      "Status",
      "Quantidade",
      "Nomes",
      "Data da resposta",
    ];

    const linhas = confirmacoes.map((confirmacao) => [
      confirmacao.id,
      confirmacao.status === "yes" ? "Vai" : "Não vai",
      confirmacao.quantidade,
      confirmacao.nomes.join(" / "),
      formatarData(confirmacao.criado_em),
    ]);

    const conteudo = [cabecalho, ...linhas]
      .map((linha) =>
        linha
          .map((valor) => {
            const texto = String(valor).replaceAll('"', '""');
            return `"${texto}"`;
          })
          .join(";"),
      )
      .join("\n");

    const arquivo = new Blob(["\uFEFF" + conteudo], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");

    link.href = url;
    link.download = "confirmacoes-convidados.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function formatarData(data: string) {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(data));
  }

  return (
    <main className="admin-page">
      <section className="admin-container">
        <header className="admin-header">
          <div>
            <span className="admin-subtitle">ÁREA ADMINISTRATIVA</span>
            <h1>Painel de confirmações</h1>
            <p>
              Visualize, edite e exclua as respostas dos convidados.
            </p>
          </div>

          <button
            className="refresh-button"
            type="button"
            onClick={buscarConfirmacoes}
            disabled={carregando}
          >
            <RefreshCw
              size={18}
              className={carregando ? "spinning" : ""}
            />
            Atualizar
          </button>
        </header>

        <section className="summary-grid">
          <div className="summary-card">
            <Users size={25} />
            <div>
              <span>Pessoas confirmadas</span>
              <strong>{totalPessoasConfirmadas}</strong>
            </div>
          </div>

          <div className="summary-card">
            <div className="status-circle positive">✓</div>
            <div>
              <span>Respostas positivas</span>
              <strong>{totalConfirmacoes}</strong>
            </div>
          </div>

          <div className="summary-card">
            <div className="status-circle negative">×</div>
            <div>
              <span>Não irão</span>
              <strong>{totalRecusas}</strong>
            </div>
          </div>
        </section>

        <section className="toolbar">
          <div className="search-box">
            <Search size={19} />

            <input
              type="text"
              placeholder="Pesquisar pelo nome..."
              value={pesquisa}
              onChange={(event) => setPesquisa(event.target.value)}
            />
          </div>

          <button
            className="export-button"
            type="button"
            onClick={exportarExcel}
            disabled={confirmacoes.length === 0}
          >
            <Download size={18} />
            Exportar Excel
          </button>
        </section>

        <section className="table-card">
          {carregando ? (
            <div className="empty-state">
              <RefreshCw className="spinning" size={35} />
              <p>Carregando confirmações...</p>
            </div>
          ) : confirmacoesFiltradas.length === 0 ? (
            <div className="empty-state">
              <Users size={42} />
              <h2>Nenhuma confirmação encontrada</h2>
              <p>
                As novas respostas aparecerão automaticamente aqui.
              </p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Convidado(s)</th>
                    <th>Status</th>
                    <th>Pessoas</th>
                    <th>Data</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {confirmacoesFiltradas.map((confirmacao) => (
                    <tr key={confirmacao.id}>
                      <td>
                        <div className="names-list">
                          {confirmacao.nomes.map((nome, index) => (
                            <span key={`${confirmacao.id}-${index}`}>
                              {nome}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td>
                        <span
                          className={
                            confirmacao.status === "yes"
                              ? "status-badge confirmed"
                              : "status-badge declined"
                          }
                        >
                          {confirmacao.status === "yes"
                            ? "Confirmado"
                            : "Não irá"}
                        </span>
                      </td>

                      <td>{confirmacao.quantidade}</td>

                      <td>{formatarData(confirmacao.criado_em)}</td>

                      <td>
                        <div className="actions">
                          <button
                            className="edit-button"
                            type="button"
                            title="Editar"
                            onClick={() => abrirEdicao(confirmacao)}
                          >
                            <Edit3 size={17} />
                          </button>

                          <button
                            className="delete-button"
                            type="button"
                            title="Excluir"
                            onClick={() =>
                              setRegistroExcluindo(confirmacao)
                            }
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>

      {registroEditando && (
        <div className="modal-overlay">
          <div className="admin-modal">
            <button
              className="modal-close"
              type="button"
              onClick={() => setRegistroEditando(null)}
            >
              <X size={22} />
            </button>

            <h2>Editar confirmação</h2>
            <p>Altere os dados necessários e clique em salvar.</p>

            <label>Status</label>

            <div className="status-options">
              <button
                type="button"
                className={formEdicao.status === "yes" ? "selected" : ""}
                onClick={() => alterarStatus("yes")}
              >
                Vai ao evento
              </button>

              <button
                type="button"
                className={formEdicao.status === "no" ? "selected" : ""}
                onClick={() => alterarStatus("no")}
              >
                Não vai
              </button>
            </div>

            {formEdicao.status === "yes" && (
              <>
                <label>Quantidade de pessoas</label>

                <input
                  type="number"
                  min={1}
                  max={20}
                  value={formEdicao.quantidade}
                  onChange={(event) =>
                    alterarQuantidade(Number(event.target.value))
                  }
                />
              </>
            )}

            <label>
              {formEdicao.status === "yes"
                ? "Nome dos convidados"
                : "Nome da pessoa"}
            </label>

            <div className="edit-names">
              {formEdicao.nomes.map((nome, index) => (
                <input
                  key={index}
                  type="text"
                  placeholder={`Nome ${index + 1}`}
                  value={nome}
                  onChange={(event) =>
                    alterarNome(index, event.target.value)
                  }
                />
              ))}
            </div>

            <div className="modal-actions">
              <button
                className="cancel-button"
                type="button"
                onClick={() => setRegistroEditando(null)}
              >
                Cancelar
              </button>

              <button
                className="save-button"
                type="button"
                onClick={salvarEdicao}
                disabled={salvando}
              >
                {salvando ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </div>
        </div>
      )}

      {registroExcluindo && (
        <div className="modal-overlay">
          <div className="admin-modal delete-modal">
            <div className="delete-icon">
              <Trash2 size={30} />
            </div>

            <h2>Excluir confirmação?</h2>

            <p>
              A confirmação de{" "}
              <strong>{registroExcluindo.nomes.join(", ")}</strong> será
              apagada permanentemente.
            </p>

            <div className="modal-actions">
              <button
                className="cancel-button"
                type="button"
                onClick={() => setRegistroExcluindo(null)}
              >
                Cancelar
              </button>

              <button
                className="confirm-delete-button"
                type="button"
                onClick={excluirConfirmacao}
                disabled={salvando}
              >
                {salvando ? "Excluindo..." : "Sim, excluir"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .admin-page {
          min-height: 100vh;
          padding: 40px 20px;
          background: #f5f1e8;
          color: #28342d;
          font-family: Arial, Helvetica, sans-serif;
        }

        .admin-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
        }

        .admin-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 30px;
        }

        .admin-subtitle {
          color: #a98343;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .admin-header h1 {
          margin: 8px 0;
          font-size: clamp(30px, 5vw, 48px);
          font-family: Georgia, serif;
          font-weight: 500;
        }

        .admin-header p {
          margin: 0;
          color: #6b746e;
        }

        button {
          font: inherit;
          cursor: pointer;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .refresh-button,
        .export-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 0;
          border-radius: 10px;
          padding: 13px 18px;
          font-weight: 700;
        }

        .refresh-button {
          background: #ffffff;
          color: #355343;
          box-shadow: 0 8px 30px rgba(41, 58, 48, 0.08);
        }

        .export-button {
          background: #355343;
          color: white;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          margin-bottom: 24px;
        }

        .summary-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 22px;
          background: white;
          border: 1px solid rgba(169, 131, 67, 0.17);
          border-radius: 16px;
          box-shadow: 0 12px 35px rgba(41, 58, 48, 0.06);
        }

        .summary-card svg {
          color: #a98343;
        }

        .summary-card div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .summary-card span {
          color: #6b746e;
          font-size: 13px;
        }

        .summary-card strong {
          font-size: 28px;
        }

        .status-circle {
          width: 36px;
          height: 36px;
          display: flex !important;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: white;
          font-size: 22px;
          font-weight: 800;
        }

        .status-circle.positive {
          background: #527962;
        }

        .status-circle.negative {
          background: #a95c5c;
        }

        .toolbar {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 18px;
        }

        .search-box {
          width: 100%;
          max-width: 480px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 16px;
          background: white;
          border: 1px solid #ded8cb;
          border-radius: 10px;
        }

        .search-box svg {
          color: #8c938f;
        }

        .search-box input {
          width: 100%;
          border: 0;
          outline: none;
          padding: 14px 0;
          background: transparent;
          font-size: 15px;
        }

        .table-card {
          min-height: 240px;
          overflow: hidden;
          background: white;
          border-radius: 16px;
          border: 1px solid rgba(169, 131, 67, 0.17);
          box-shadow: 0 12px 40px rgba(41, 58, 48, 0.07);
        }

        .table-wrapper {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 800px;
        }

        th,
        td {
          padding: 17px 18px;
          text-align: left;
          border-bottom: 1px solid #eee9df;
          vertical-align: middle;
        }

        th {
          background: #faf8f3;
          color: #69716c;
          font-size: 12px;
          letter-spacing: 0.6px;
          text-transform: uppercase;
        }

        td {
          font-size: 14px;
        }

        tbody tr:hover {
          background: #fcfbf8;
        }

        .names-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-weight: 600;
        }

        .names-list span:not(:first-child) {
          color: #737b76;
          font-size: 12px;
          font-weight: 400;
        }

        .status-badge {
          display: inline-flex;
          padding: 7px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 800;
        }

        .status-badge.confirmed {
          color: #376048;
          background: #e6f0e9;
        }

        .status-badge.declined {
          color: #8b4343;
          background: #f6e7e7;
        }

        .actions {
          display: flex;
          gap: 8px;
        }

        .actions button {
          width: 37px;
          height: 37px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 0;
          border-radius: 8px;
        }

        .edit-button {
          background: #eee9dd;
          color: #795f31;
        }

        .delete-button {
          background: #f6e5e5;
          color: #9c4545;
        }

        .empty-state {
          min-height: 300px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 30px;
          text-align: center;
          color: #757d78;
        }

        .empty-state h2 {
          margin: 16px 0 6px;
          color: #344239;
        }

        .empty-state p {
          margin: 0;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(26, 34, 29, 0.7);
          backdrop-filter: blur(5px);
        }

        .admin-modal {
          position: relative;
          width: 100%;
          max-width: 520px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 30px;
          background: white;
          border-radius: 18px;
          box-shadow: 0 25px 80px rgba(0, 0, 0, 0.25);
        }

        .admin-modal h2 {
          margin: 0 0 8px;
          font-family: Georgia, serif;
          font-size: 28px;
        }

        .admin-modal > p {
          margin: 0 0 24px;
          color: #6c746f;
          line-height: 1.55;
        }

        .admin-modal label {
          display: block;
          margin: 18px 0 8px;
          font-size: 13px;
          font-weight: 800;
        }

        .admin-modal input {
          width: 100%;
          border: 1px solid #dcd7cb;
          border-radius: 9px;
          padding: 13px;
          outline: none;
          font-size: 15px;
        }

        .admin-modal input:focus {
          border-color: #a98343;
        }

        .modal-close {
          position: absolute;
          top: 15px;
          right: 15px;
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 0;
          border-radius: 50%;
          background: #f1eee7;
        }

        .status-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .status-options button {
          padding: 12px;
          border: 1px solid #dcd7cb;
          border-radius: 9px;
          background: white;
        }

        .status-options button.selected {
          border-color: #355343;
          background: #355343;
          color: white;
        }

        .edit-names {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 26px;
        }

        .modal-actions button {
          border: 0;
          border-radius: 9px;
          padding: 12px 16px;
          font-weight: 700;
        }

        .cancel-button {
          background: #efede7;
          color: #505852;
        }

        .save-button {
          background: #355343;
          color: white;
        }

        .confirm-delete-button {
          background: #a64d4d;
          color: white;
        }

        .delete-modal {
          max-width: 430px;
          text-align: center;
        }

        .delete-modal .modal-actions {
          justify-content: center;
        }

        .delete-icon {
          width: 64px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 18px;
          border-radius: 50%;
          color: #a64d4d;
          background: #f7e8e8;
        }

        .spinning {
          animation: spin 0.9s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 800px) {
          .admin-page {
            padding: 25px 14px;
          }

          .admin-header,
          .toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .summary-grid {
            grid-template-columns: 1fr;
          }

          .search-box {
            max-width: none;
          }

          .refresh-button,
          .export-button {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}