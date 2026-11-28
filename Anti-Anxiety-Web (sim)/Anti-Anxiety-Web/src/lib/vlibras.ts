let carregamento: Promise<void> | undefined;

export function ativarVLibras(): Promise<void> {
  if (carregamento) return carregamento;
  carregamento = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      carregamento = undefined;
      reject(new Error("Não foi possível carregar o VLibras."));
    };
    document.body.appendChild(script);
  });
  return carregamento;
}
