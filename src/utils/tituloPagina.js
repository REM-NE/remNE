import { useEffect } from "react";

export const definirTitulo = (pagina) => {
  document.title = `REM-NE - ${pagina}`;
};

export function useTituloPagina(pagina) {
  useEffect(() => {
    if (pagina) definirTitulo(pagina);
  }, [pagina]);
}

const titulosPorRota = {
  "/": "Início",
  "/eventos-e-noticias": "Eventos e notícias",
  "/recursos-educacionais": "Recursos educacionais",
  "/publicacoes": "Publicações científicas",
  "/biblioteca": "Biblioteca",
  "/sobre": "Sobre",
  "/auth/login": "Entrar",
  "/home/edit": "Editor da página inicial",
  "/eventos-e-noticias/edit": "Editor de eventos e notícias",
  "/recursos-educacionais/edit": "Editor de recursos educacionais",
  "/publicacoes/edit": "Editor de publicações",
  "/biblioteca/edit": "Editor da biblioteca",
  "/sobre/edit": "Editor da página Sobre",
  "/sobre/mapa/edit": "Editor do mapa da rede",
};

export function tituloDaRota(caminho) {
  const [, secao, tipo] = caminho.split("/");
  return titulosPorRota[caminho] || (tipo === "post" && titulosPorRota[`/${secao}`]) || "Página não encontrada";
}
