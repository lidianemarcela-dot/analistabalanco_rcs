export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage: string | null;
}

export async function parseJsonResponse<T>(
  response: Response
): Promise<SafeJsonResult<T>> {
  const rawText = await response.text();
  const trimmed = rawText.trim();

  let parsed: unknown = null;
  if (trimmed.length > 0) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = null;
    }
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (!response.ok) {
      const msg =
        typeof obj.error === 'string' && obj.error.trim()
          ? obj.error
          : typeof obj.message === 'string' && obj.message.trim()
            ? obj.message
            : `Erro no servidor (HTTP ${response.status}).`;
      return {
        ok: false,
        status: response.status,
        data: null,
        errorMessage: msg,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: parsed as T,
      errorMessage: null,
    };
  }

  // Non-JSON response (e.g. reverse proxy HTML/text page or timeout)
  const lower = trimmed.toLowerCase();
  let friendlyError = `O servidor retornou uma resposta inválida (HTTP ${response.status}).`;

  if (response.status === 413 || lower.includes('too large') || lower.includes('payload')) {
    friendlyError =
      'O arquivo enviado excede o tamanho máximo suportado pelo servidor. Tente reduzir o PDF ou enviar a planilha em Excel/CSV.';
  } else if (
    response.status === 502 ||
    response.status === 503 ||
    response.status === 504 ||
    lower.includes('the page') ||
    lower.includes('gateway') ||
    lower.includes('timeout')
  ) {
    friendlyError =
      'O servidor ou proxy de rede demorou para responder (HTTP ' +
      response.status +
      '). Tente novamente ou utilize a aba Fallback IA.';
  } else if (!response.ok) {
    friendlyError = `Falha na requisição ao servidor (HTTP ${response.status}).`;
  }

  return {
    ok: false,
    status: response.status,
    data: null,
    errorMessage: friendlyError,
  };
}
