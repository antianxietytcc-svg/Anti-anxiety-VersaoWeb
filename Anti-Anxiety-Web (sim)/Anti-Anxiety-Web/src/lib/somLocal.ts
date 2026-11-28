const chave = (uid: string) => "anti-anxiety-som-local:" + uid;

export function obterSomLocal(uid?: string): string | null {
  if (!uid || typeof window === "undefined") return null;
  try { return window.localStorage.getItem(chave(uid)); }
  catch { return null; }
}

export function removerSomLocal(uid: string) {
  window.localStorage.removeItem(chave(uid));
}

export async function enviarSomLocal(uid: string, arquivo: File) {
  if (!arquivo.type.startsWith("audio/") || arquivo.size > 2 * 1024 * 1024) {
    throw new Error("Escolha um arquivo de áudio de até 2 MB.");
  }
  const uri = await new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = reject;
    leitor.readAsDataURL(arquivo);
  });
  window.localStorage.setItem(chave(uid), uri);
}

export function escolherSomLocal(onSelecionar: (arquivo: File) => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "audio/*";
  input.addEventListener("change", () => {
    const arquivo = input.files?.[0];
    if (arquivo) onSelecionar(arquivo);
  }, { once: true });
  input.click();
}
