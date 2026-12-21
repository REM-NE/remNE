import { tituloDaRota } from "./tituloPagina";

test.each([
  ["/", "Início"],
  ["/sobre", "Sobre"],
  ["/sobre/mapa/edit", "Editor do mapa da rede"],
  ["/eventos-e-noticias/post/abc123", "Eventos e notícias"],
  ["/publicacoes/post/xyz", "Publicações científicas"],
  ["/eventos-e-noticias/qualquer", "Página não encontrada"],
  ["/nao-existe", "Página não encontrada"],
])("%s vira %s", (caminho, titulo) => {
  expect(tituloDaRota(caminho)).toBe(titulo);
});
