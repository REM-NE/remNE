import dadosIniciais from "./dadosIniciais.json";
import { linkSeguro, ufsComInstituicao, validarInstituicao } from "./instituicoes";

jest.mock("../../utils/firebaseConfig", () => ({ db: {} }));
jest.mock("../../cotrollers/firebaseCollections", () => ({ uploadImage: jest.fn() }));

const membro = (campos = {}) => ({ nome: "Ana Souza", email: "ana@ufal.br", link_lattes: "http://lattes.cnpq.br/1", url_imagem: "", ...campos });
const instituicao = (campos = {}) => ({ uf: "AL", sigla: "UFAL", nome: "Universidade Federal de Alagoas", membros: [membro()], ...campos });

describe("validarInstituicao", () => {
  test("Aceita uma instituição válida", () => {
    expect(validarInstituicao(instituicao())).toBeNull();
  });

  test("Aceita membro sem email, Lattes e foto", () => {
    expect(validarInstituicao(instituicao({ membros: [membro({ email: "", link_lattes: "" })] }))).toBeNull();
  });

  test.each([
    ["estado fora da lista", { uf: "XX" }],
    ["sigla vazia", { sigla: "   " }],
    ["nome vazio", { nome: "" }],
    ["nome longo demais", { nome: "a".repeat(151) }],
    ["membro sem nome", { membros: [membro({ nome: " " })] }],
    ["email inválido", { membros: [membro({ email: "ana@" })] }],
    ["Lattes com javascript:", { membros: [membro({ link_lattes: "javascript:alert(1)" })] }],
    ["foto que não é imagem", { membros: [membro({ arquivoImagem: { type: "text/html" } })] }],
  ])("Recusa %s", (_, campos) => {
    expect(validarInstituicao(instituicao(campos))).toEqual(expect.any(String));
  });
});

test("ufsComInstituicao devolve cada estado uma vez, em minúsculo", () => {
  const ufs = ufsComInstituicao([instituicao(), instituicao({ sigla: "IFAL" }), instituicao({ uf: "BA" })]);
  expect([...ufs].sort()).toEqual(["al", "ba"]);
});

test("linkSeguro só deixa passar http e https", () => {
  expect(linkSeguro("https://lattes.cnpq.br/1")).toBe("https://lattes.cnpq.br/1");
  expect(linkSeguro("javascript:alert(1)")).toBeUndefined();
  expect(linkSeguro("")).toBeUndefined();
});

test("Os dados de importação são todos válidos e geram ids únicos", () => {
  dadosIniciais.forEach((item) => expect(validarInstituicao(item)).toBeNull());
  const ids = dadosIniciais.map((item) => `${item.uf}-${item.sigla}`.toLowerCase());
  expect(new Set(ids).size).toBe(ids.length);
  ids.forEach((id) => expect(id).not.toContain("/"));
});
