package com.flowforge.workflow;

/**
 * Payload de grafo rejeitado pela validação de negócio → 400.
 *
 * <p>Cobre o mismatch de {@code workflowVersionId} (body ≠ URL) e as falhas de
 * {@code validateGraphData}: listas/elementos nulos, {@code nodeKey}/
 * {@code nodeType} em branco ou acima do limite da coluna, chaves/ids de nó
 * duplicados, ids de conexão duplicados, referências a nós inexistentes e
 * self-loops. Todas são problemas do PEDIDO — 400, não 500.
 *
 * <p>A mensagem é fixa por tipo de falha (sem IDs de banco, sem SQL); detalhes
 * pontuais do payload (ex.: chave duplicada) são permitidos porque o cliente
 * enviou aquele valor e precisa saber o que corrigir.
 */
public class InvalidGraphDataException extends RuntimeException {

    public InvalidGraphDataException(String message) {
        super(message);
    }
}
