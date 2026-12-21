import { useCallback, useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { notify } from "../../App";
import "./editorMapa.css";
import {
  ESTADOS,
  carregarInstituicoes,
  excluirInstituicao,
  importarDadosIniciais,
  salvarInstituicao,
  validarInstituicao,
} from "./instituicoes";

const membroVazio = () => ({ nome: "", email: "", link_lattes: "", url_imagem: "" });

const comChave = (instituicao) => ({ ...instituicao, chave: instituicao.id || crypto.randomUUID() });

const nomeDoEstado = (uf) => ESTADOS.find((estado) => estado.uf === uf)?.nome;

const iniciais = (nome) =>
  nome.split(" ").filter(Boolean).map((parte) => parte[0]).join("").substring(0, 2).toUpperCase();

const plural = (quantidade, singular, varios) => `${quantidade} ${quantidade === 1 ? singular : varios}`;

function agruparPorEstado(instituicoes) {
  const grupos = new Map();
  instituicoes.forEach((instituicao) => {
    const titulo = nomeDoEstado(instituicao.uf) || "Sem estado definido";
    grupos.set(titulo, [...(grupos.get(titulo) || []), instituicao]);
  });
  return [...grupos].sort(([a], [b]) => {
    if (a === "Sem estado definido") return -1;
    if (b === "Sem estado definido") return 1;
    return a.localeCompare(b, "pt-BR");
  });
}

export default function EditorMapa() {
  const [instituicoes, setInstituicoes] = useState([]);
  const [abertas, setAbertas] = useState(new Set());
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [paraExcluir, setParaExcluir] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setInstituicoes((await carregarInstituicoes()).map(comChave));
    } catch {
      notify("Não foi possível carregar as instituições.", "error");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const alternar = (chave) =>
    setAbertas((atuais) => {
      const novas = new Set(atuais);
      novas.has(chave) ? novas.delete(chave) : novas.add(chave);
      return novas;
    });

  const substituir = (chave, mudanca) =>
    setInstituicoes((lista) => lista.map((item) => (item.chave === chave ? { ...item, ...mudanca } : item)));

  const alterar = (chave, mudanca) => substituir(chave, { ...mudanca, alterada: true });

  const alterarMembro = (instituicao, indice, mudanca) =>
    alterar(instituicao.chave, {
      membros: instituicao.membros.map((membro, i) => (i === indice ? { ...membro, ...mudanca } : membro)),
    });

  function adicionarInstituicao() {
    const nova = comChave({ uf: "", sigla: "", nome: "", membros: [membroVazio()], alterada: true });
    setInstituicoes((lista) => [nova, ...lista]);
    setAbertas((atuais) => new Set(atuais).add(nova.chave));
  }

  async function salvar(instituicao) {
    const erro = validarInstituicao(instituicao);
    if (erro) return notify(erro, "error");

    setOcupado(instituicao.chave);
    try {
      const salva = await salvarInstituicao(instituicao);
      substituir(instituicao.chave, { ...salva, alterada: false });
      notify(`${salva.sigla} salva.`);
    } catch {
      notify("Não foi possível salvar a instituição.", "error");
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarExclusao() {
    const instituicao = paraExcluir;
    setParaExcluir(null);

    setOcupado(true);
    try {
      if (instituicao.id) await excluirInstituicao(instituicao.id);
      setInstituicoes((lista) => lista.filter((item) => item.chave !== instituicao.chave));
      notify(`${instituicao.sigla || "Instituição"} excluída.`);
    } catch {
      notify("Não foi possível excluir a instituição.", "error");
    } finally {
      setOcupado(false);
    }
  }

  async function importar() {
    setOcupado(true);
    try {
      const quantidade = await importarDadosIniciais();
      await carregar();
      notify(`${quantidade} instituições importadas.`);
    } catch {
      notify("Não foi possível importar os dados iniciais.", "error");
    } finally {
      setOcupado(false);
    }
  }

  if (carregando) return <p className="container flex-grow-1 library main">Carregando...</p>;

  return (
    <div className="editor-mapa container main top-spacing pb-5">
      <header className="editor-mapa__topo">
        <div>
          <h2 className="editor-mapa__titulo">Editor do mapa da rede</h2>
          <p className="editor-mapa__ajuda">
            Um estado fica vermelho no mapa quando tem pelo menos uma instituição cadastrada.
            {instituicoes.length > 0 &&
              ` ${plural(instituicoes.length, "instituição", "instituições")} e ${plural(
                instituicoes.reduce((total, item) => total + item.membros.length, 0),
                "membro",
                "membros"
              )}.`}
          </p>
        </div>
        <button className="editor-mapa__botao editor-mapa__botao--primario" disabled={!!ocupado} onClick={adicionarInstituicao}>
          Adicionar instituição
        </button>
      </header>

      {!instituicoes.length && (
        <div className="editor-mapa__vazio">
          <p>Nenhuma instituição cadastrada. Importe as instituições e os membros que estavam no site.</p>
          <button className="editor-mapa__botao editor-mapa__botao--primario" disabled={!!ocupado} onClick={importar}>
            Importar dados iniciais
          </button>
        </div>
      )}

      {agruparPorEstado(instituicoes).map(([estado, doEstado]) => (
        <section key={estado} className="editor-mapa__estado" aria-label={estado}>
          <h3 className="editor-mapa__estado-titulo">
            {estado} <span>{plural(doEstado.length, "instituição", "instituições")}</span>
          </h3>

          <ul className="editor-mapa__lista">
            {doEstado.map((instituicao) => {
              const aberta = abertas.has(instituicao.chave);
              const idPainel = `painel-${instituicao.chave}`;
              return (
                <li key={instituicao.chave} className={`editor-mapa__instituicao ${aberta ? "is-aberta" : ""}`}>
                  <button
                    type="button"
                    className="editor-mapa__linha"
                    aria-expanded={aberta}
                    aria-controls={idPainel}
                    onClick={() => alternar(instituicao.chave)}
                  >
                    <span className="editor-mapa__sigla">{instituicao.sigla || "Nova instituição"}</span>
                    <span className="editor-mapa__nome">{instituicao.nome}</span>
                    <span className="editor-mapa__meta">
                      {instituicao.alterada && <span className="editor-mapa__selo">Não salvo</span>}
                      <span className="editor-mapa__contagem">{plural(instituicao.membros.length, "membro", "membros")}</span>
                    </span>
                    <svg className="editor-mapa__seta" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {aberta && (
                    <div id={idPainel} className="editor-mapa__painel">
                      <div className="editor-mapa__dados">
                        <div className="editor-mapa__campo">
                          <label htmlFor={`uf-${instituicao.chave}`}>Estado</label>
                          <select
                            id={`uf-${instituicao.chave}`}
                            className="form-select"
                            value={instituicao.uf}
                            onChange={(e) => alterar(instituicao.chave, { uf: e.target.value })}
                          >
                            <option value="">Escolha o estado</option>
                            {ESTADOS.map((item) => (
                              <option key={item.uf} value={item.uf}>{item.nome}</option>
                            ))}
                          </select>
                        </div>
                        <Campo id={`sigla-${instituicao.chave}`} rotulo="Sigla" valor={instituicao.sigla} maximo={30}
                          aoMudar={(valor) => alterar(instituicao.chave, { sigla: valor })} />
                        <Campo id={`nome-${instituicao.chave}`} rotulo="Nome" valor={instituicao.nome} maximo={150}
                          aoMudar={(valor) => alterar(instituicao.chave, { nome: valor })} />
                      </div>

                      <h4 className="editor-mapa__subtitulo">Membros</h4>
                      {!instituicao.membros.length && <p className="editor-mapa__ajuda">Nenhum membro cadastrado.</p>}
                      <ul className="editor-mapa__membros">
                        {instituicao.membros.map((membro, indice) => {
                          const id = `${instituicao.chave}-${indice}`;
                          return (
                            <li key={indice} className="editor-mapa__membro">
                              <div className="editor-mapa__foto">
                                {membro.url_imagem ? (
                                  <img src={membro.url_imagem} alt={membro.nome ? `Foto de ${membro.nome}` : "Foto do membro"} />
                                ) : (
                                  <span aria-hidden="true">{iniciais(membro.nome) || "?"}</span>
                                )}
                                <input
                                  id={`membro-foto-${id}`}
                                  type="file"
                                  accept="image/*"
                                  className="visually-hidden"
                                  onChange={(e) => {
                                    const arquivo = e.target.files[0];
                                    if (arquivo) alterarMembro(instituicao, indice, { arquivoImagem: arquivo, url_imagem: URL.createObjectURL(arquivo) });
                                  }}
                                />
                                <label htmlFor={`membro-foto-${id}`} className="editor-mapa__link">
                                  {membro.url_imagem ? "Trocar foto" : "Enviar foto"}
                                </label>
                              </div>

                              <div className="editor-mapa__campos-membro">
                                <Campo id={`membro-nome-${id}`} rotulo="Nome" valor={membro.nome} maximo={120}
                                  aoMudar={(valor) => alterarMembro(instituicao, indice, { nome: valor })} />
                                <Campo id={`membro-email-${id}`} rotulo="Email" tipo="email" valor={membro.email}
                                  aoMudar={(valor) => alterarMembro(instituicao, indice, { email: valor })} />
                                <Campo id={`membro-lattes-${id}`} rotulo="Link do Lattes" tipo="url" valor={membro.link_lattes}
                                  aoMudar={(valor) => alterarMembro(instituicao, indice, { link_lattes: valor })} />
                              </div>

                              <button
                                type="button"
                                className="editor-mapa__link editor-mapa__link--perigo"
                                aria-label={`Remover ${membro.nome || "membro"}`}
                                onClick={() => alterar(instituicao.chave, { membros: instituicao.membros.filter((_, i) => i !== indice) })}
                              >
                                Remover
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <button
                        type="button"
                        className="editor-mapa__botao editor-mapa__botao--secundario"
                        onClick={() => alterar(instituicao.chave, { membros: [...instituicao.membros, membroVazio()] })}
                      >
                        Adicionar membro
                      </button>

                      <div className="editor-mapa__acoes">
                        <button className="editor-mapa__botao editor-mapa__botao--perigo" disabled={!!ocupado} onClick={() => setParaExcluir(instituicao)}>
                          Excluir instituição
                        </button>
                        <button className="editor-mapa__botao editor-mapa__botao--primario" disabled={!!ocupado} onClick={() => salvar(instituicao)}>
                          {ocupado === instituicao.chave ? "Salvando..." : "Salvar instituição"}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <Modal show={!!paraExcluir} onHide={() => setParaExcluir(null)} centered className="editor-mapa-modal">
        <Modal.Header closeButton>
          <Modal.Title>Excluir instituição</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Excluir {paraExcluir?.sigla || "esta instituição"} e todos os seus membros? Essa ação não pode ser desfeita.
        </Modal.Body>
        <Modal.Footer>
          <button className="editor-mapa__botao editor-mapa__botao--secundario" onClick={() => setParaExcluir(null)}>Cancelar</button>
          <button className="editor-mapa__botao editor-mapa__botao--perigo-cheio" onClick={confirmarExclusao}>Excluir</button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

function Campo({ id, rotulo, valor, aoMudar, tipo = "text", maximo }) {
  return (
    <div className="editor-mapa__campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type={tipo} className="form-control" value={valor} maxLength={maximo}
        onChange={(e) => aoMudar(e.target.value)} />
    </div>
  );
}
