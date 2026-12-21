import { addDoc, collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { uploadImage } from "../../cotrollers/firebaseCollections";
import { db } from "../../utils/firebaseConfig";

export const COLECAO = "instituicoes";

export const ESTADOS = [
  { uf: "AC", nome: "Acre" },
  { uf: "AL", nome: "Alagoas" },
  { uf: "AP", nome: "Amapá" },
  { uf: "AM", nome: "Amazonas" },
  { uf: "BA", nome: "Bahia" },
  { uf: "CE", nome: "Ceará" },
  { uf: "DF", nome: "Distrito Federal" },
  { uf: "ES", nome: "Espírito Santo" },
  { uf: "GO", nome: "Goiás" },
  { uf: "MA", nome: "Maranhão" },
  { uf: "MT", nome: "Mato Grosso" },
  { uf: "MS", nome: "Mato Grosso do Sul" },
  { uf: "MG", nome: "Minas Gerais" },
  { uf: "PA", nome: "Pará" },
  { uf: "PB", nome: "Paraíba" },
  { uf: "PR", nome: "Paraná" },
  { uf: "PE", nome: "Pernambuco" },
  { uf: "PI", nome: "Piauí" },
  { uf: "RJ", nome: "Rio de Janeiro" },
  { uf: "RN", nome: "Rio Grande do Norte" },
  { uf: "RS", nome: "Rio Grande do Sul" },
  { uf: "RO", nome: "Rondônia" },
  { uf: "RR", nome: "Roraima" },
  { uf: "SC", nome: "Santa Catarina" },
  { uf: "SP", nome: "São Paulo" },
  { uf: "SE", nome: "Sergipe" },
  { uf: "TO", nome: "Tocantins" },
];

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const linkSeguro = (url) => (/^https?:\/\//i.test(url || "") ? url : undefined);

export const ufsComInstituicao = (instituicoes) =>
  new Set(instituicoes.map((instituicao) => instituicao.uf.toLowerCase()));

export function validarInstituicao(instituicao) {
  if (!ESTADOS.some((estado) => estado.uf === instituicao.uf)) return "Escolha o estado da instituição.";

  const sigla = instituicao.sigla.trim();
  if (!sigla || sigla.length > 30) return "Informe a sigla da instituição (até 30 caracteres).";

  const nome = instituicao.nome.trim();
  if (!nome || nome.length > 150) return "Informe o nome da instituição (até 150 caracteres).";

  for (const membro of instituicao.membros) {
    const nomeMembro = membro.nome.trim();
    if (!nomeMembro || nomeMembro.length > 120) return "Informe o nome de todos os membros (até 120 caracteres).";
    if (membro.email.trim() && !FORMATO_EMAIL.test(membro.email.trim())) return `Email inválido para ${nomeMembro}.`;
    if (membro.link_lattes.trim() && !linkSeguro(membro.link_lattes.trim())) return `O link do Lattes de ${nomeMembro} precisa começar com http:// ou https://.`;
    if (membro.arquivoImagem && !membro.arquivoImagem.type.startsWith("image/")) return `A foto de ${nomeMembro} precisa ser uma imagem.`;
  }

  return null;
}

const limparMembro = (membro) => ({
  nome: membro.nome.trim(),
  email: membro.email.trim(),
  link_lattes: membro.link_lattes.trim(),
  url_imagem: membro.url_imagem || "",
});

const limparInstituicao = (instituicao, membros) => ({
  uf: instituicao.uf,
  sigla: instituicao.sigla.trim(),
  nome: instituicao.nome.trim(),
  membros: membros.map(limparMembro),
});

export async function carregarInstituicoes() {
  const snap = await getDocs(collection(db, COLECAO));
  return snap.docs
    .map((documento) => ({ id: documento.id, ...documento.data() }))
    .sort((a, b) => a.sigla.localeCompare(b.sigla, "pt-BR"));
}

export async function salvarInstituicao(instituicao) {
  const membros = await Promise.all(
    instituicao.membros.map(async (membro) =>
      membro.arquivoImagem ? { ...membro, url_imagem: (await uploadImage(membro.arquivoImagem)).url } : membro
    )
  );
  const dados = limparInstituicao(instituicao, membros);

  if (instituicao.id) {
    await updateDoc(doc(db, COLECAO, instituicao.id), dados);
    return { id: instituicao.id, ...dados };
  }
  const referencia = await addDoc(collection(db, COLECAO), dados);
  return { id: referencia.id, ...dados };
}

export const excluirInstituicao = (id) => deleteDoc(doc(db, COLECAO, id));

export async function importarDadosIniciais() {
  const { default: dadosIniciais } = await import("./dadosIniciais.json");
  await Promise.all(
    dadosIniciais.map((instituicao) =>
      setDoc(
        doc(db, COLECAO, `${instituicao.uf}-${instituicao.sigla}`.toLowerCase()),
        limparInstituicao(instituicao, instituicao.membros)
      )
    )
  );
  return dadosIniciais.length;
}
