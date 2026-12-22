package com.flowforge.workflow;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import java.util.UUID;

import com.flowforge.workflow.dto.NodeDTO;
import com.flowforge.workflow.dto.ConnectionDTO;
import com.flowforge.workflow.dto.ValidationIssue;
import com.flowforge.workflow.dto.ValidationResult;
import com.flowforge.workflow.enums.Severity;
import com.flowforge.workflow.dto.WorkflowVersionGraphDataDTO;

import org.springframework.stereotype.Service;

/**
 * Serviço de validação do grafo do workflow.
 * <p>
 * Este serviço é read-only e não modifica nenhum dado no banco.
 * Implementa as regras E1-E13 e T1-T14 conforme especificado.
 *
 * <p><b>Limites defensivos de tamanho ({@code GRAPH_TOO_LARGE}).</b> A
 * validação roda de forma síncrona dentro do request (BFS + DFS, O(V+E)) sobre
 * payload não confiável, então o tamanho do grafo é limitado ANTES de qualquer
 * algoritmo ({@link #MAX_NODES}/{@link #MAX_CONNECTIONS}); acima do limite a
 * resposta sai imediatamente com erro {@code GRAPH_TOO_LARGE} (fail-fast, sem
 * rodar DFS/BFS). Este limite de <i>contagem</i> é a proteção primária contra
 * payloads inflados: ele limita o custo dos algoritmos e da persistência
 * independentemente do tamanho em bytes do JSON. O projeto não possui limite
 * de bytes para corpo JSON (não há propriedade Spring equivalente para corpo
 * arbitrário — {@code server.max-http-header-size} cobre só headers e
 * {@code server.tomcat.max-post-size} cobre só formulários); corpo malformado
 * já é tratado com 400 pelo {@code AuthExceptionHandler}
 * ({@code HttpMessageNotReadableException}). Nenhuma dependência nova foi
 * adicionada para isso.
 */
@Service
public class WorkflowValidationService {

    /**
     * Limite defensivo de nós por grafo.
     * <p>
     * Justificativa: o editor visual opera com dezenas/até poucas centenas de
     * nós na prática; a validação é síncrona (O(V+E) com DFS recursivo) e a
     * gravação faz delete+reinsert da versão inteira numa única transação.
     * 1.000 nós é ordens de grandeza acima de qualquer grafo realista do
     * produto, mas mantém o pior caso de CPU/memória dos algoritmos
     * (inclusive a profundidade da recursão do DFS) estritamente limitado.
     */
    static final int MAX_NODES = 1_000;

    /**
     * Limite defensivo de conexões por grafo.
     * <p>
     * Justificativa: 5.000 = 5 arestas por nó no limite de {@link #MAX_NODES},
     * folgado frente ao uso real do editor (tipicamente 1-3 conexões por nó),
     * mas limita o laço de análise de arestas (BFS, checagem de TRIGGER_HAS_INPUT,
     * construção do mapa de adjacência) a trabalho previsível.
     */
    static final int MAX_CONNECTIONS = 5_000;

    /** Catálogo de tipos de nós válidos conforme flow-node-types.ts */
    private static final Set<String> VALID_NODE_TYPES = Set.of(
            "manualTrigger",
            "webhookTrigger",
            "httpRequest",
            "condition"
    );

    /** Tipos de nós que são gatilhos (iniciais) */
    private static final Set<String> TRIGGER_TYPES = Set.of("manualTrigger", "webhookTrigger");

    /** Métodos HTTP válidos para webhookTrigger */
    private static final Set<String> VALID_HTTP_METHODS = Set.of("GET", "POST", "PUT", "PATCH", "DELETE");

    /**
     * Valida um grafo de workflow e retorna o resultado.
     * <p>
     * Este método é read-only e não modifica nenhum dado.
     *
     * @param graphData os dados do grafo a validar
     * @param versionId ID da versão do workflow
     * @return resultado da validação com erros e warnings
     */
    public ValidationResult validate(WorkflowVersionGraphDataDTO graphData, UUID versionId) {
        List<ValidationIssue> errors = new ArrayList<>();
        List<ValidationIssue> warnings = new ArrayList<>();

        if (graphData == null || graphData.nodes() == null || graphData.connections() == null) {
            errors.add(new ValidationIssue(
                    "NULL_GRAPH",
                    "Graph data must include nodes and connections",
                    null,
                    null,
                    Severity.ERROR
            ));
            return new ValidationResult(false, errors, warnings, versionId, Instant.now());
        }

        List<NodeDTO> nodes = graphData.nodes();
        List<ConnectionDTO> connections = graphData.connections();

        // Fail-fast de tamanho (GRAPH_TOO_LARGE): rejeita ANTES do BFS/DFS para
        // que grafos acima do limite nunca custem O(V+E). Contrato: 200 com
        // issue ERROR de código estável GRAPH_TOO_LARGE (o /graph salva com o
        // mesmo código via InvalidGraphDataException → 400, mantendo o contrato
        // coerente: gravação não aceita o que a validação declara ERROR).
        if (nodes.size() > MAX_NODES || connections.size() > MAX_CONNECTIONS) {
            if (nodes.size() > MAX_NODES) {
                errors.add(new ValidationIssue(
                        "GRAPH_TOO_LARGE",
                        "Graph has " + nodes.size() + " nodes but the maximum allowed is " + MAX_NODES,
                        null,
                        null,
                        Severity.ERROR
                ));
            }
            if (connections.size() > MAX_CONNECTIONS) {
                errors.add(new ValidationIssue(
                        "GRAPH_TOO_LARGE",
                        "Graph has " + connections.size() + " connections but the maximum allowed is " + MAX_CONNECTIONS,
                        null,
                        null,
                        Severity.ERROR
                ));
            }
            return new ValidationResult(false, errors, warnings, versionId, Instant.now());
        }

        // E1: Grafo vazio
        if (nodes.isEmpty()) {
            errors.add(new ValidationIssue(
                    "EMPTY_GRAPH",
                    "Graph must contain at least one node",
                    null,
                    null,
                    Severity.ERROR
            ));
            return new ValidationResult(false, errors, warnings, versionId, Instant.now());
        }

        // Mapear nós por ID para acesso rápido
        Map<UUID, NodeDTO> nodesById = new HashMap<>();
        Map<String, UUID> nodeKeys = new HashMap<>();

        // E14: Verificar elementos null nas listas de nodes
        for (int i = 0; i < nodes.size(); i++) {
            NodeDTO node = nodes.get(i);
            if (node == null) {
                errors.add(new ValidationIssue(
                        "NULL_ELEMENT",
                        "Graph data must not contain null nodes",
                        null,
                        null,
                        Severity.ERROR
                ));
                continue;
            }

            if (node.id() != null) {
                nodesById.put(node.id(), node);
            } else {
                // Nó sem ID - não pode ser referenciado, mas é válido
            }

            // Verificar duplicidade de nodeKey
            String key = node.nodeKey();
            if (key != null && !key.isBlank()) {
                if (nodeKeys.containsKey(key)) {
                    errors.add(new ValidationIssue(
                            "DUPLICATE_NODE_KEY",
                            "Duplicate node key: " + key,
                            null,
                            null,
                            Severity.ERROR
                    ));
                } else {
                    nodeKeys.put(key, node.id());
                }
            }

            // E9: NodeType desconhecido
            String nodeType = node.nodeType();
            if (nodeType == null || nodeType.isBlank()) {
                errors.add(new ValidationIssue(
                        "MISSING_NODE_TYPE",
                        "Node type must be present (" + describeNode(node, i) + ")",
                        node.id(),
                        null,
                        Severity.ERROR
                ));
            } else if (!VALID_NODE_TYPES.contains(nodeType)) {
                errors.add(new ValidationIssue(
                        "INVALID_NODE_TYPE",
                        "Node type '" + nodeType + "' is not valid (" + describeNode(node, i)
                                + "). Valid types: " + VALID_NODE_TYPES,
                        node.id(),
                        null,
                        Severity.ERROR
                ));
            }

            // T1-T13: Validação de config por tipo
            validateNodeConfig(node, errors);
        }

        // E2/E3: Contar triggers (guarda null-safe explícita: Set.of().contains(null)
        // lança NPE, então o nulo do nodeType precisa ser curto-circuitado antes)
        long triggerCount = nodes.stream()
                .filter(n -> n != null && n.nodeType() != null && TRIGGER_TYPES.contains(n.nodeType()))
                .count();

        if (triggerCount == 0) {
            warnings.add(new ValidationIssue(
                    "NO_TRIGGER",
                    "Graph has no triggers. Consider adding a manual or webhook trigger.",
                    null,
                    null,
                    Severity.WARNING
            ));
        } else if (triggerCount > 1) {
            warnings.add(new ValidationIssue(
                    "MULTIPLE_TRIGGERS",
                    "Graph has multiple triggers (" + triggerCount + "). Only one trigger will be used.",
                    null,
                    null,
                    Severity.WARNING
            ));
        }

        // Construir mapa de conexões para análise
        Map<UUID, List<ConnectionDTO>> outgoingEdges = new HashMap<>();
        for (ConnectionDTO conn : connections) {
            // E15: Verificar conexão null
            if (conn == null) {
                errors.add(new ValidationIssue(
                        "NULL_ELEMENT",
                        "Graph data must not contain null connections",
                        null,
                        null,
                        Severity.ERROR
                ));
                continue;
            }

            // Validar que source e target existem (null-safe: conexão malformada
            // ou nó sem id nunca vira exceção — vira issue INVALID_*_NODE)
            boolean sourceKnown = conn.sourceNodeId() != null && nodesById.containsKey(conn.sourceNodeId());
            boolean targetKnown = conn.targetNodeId() != null && nodesById.containsKey(conn.targetNodeId());
            if (!sourceKnown) {
                errors.add(new ValidationIssue(
                        "INVALID_SOURCE_NODE",
                        "Connection references non-existent source node: " + conn.sourceNodeId(),
                        null,
                        conn.id(),
                        Severity.ERROR
                ));
            }
            if (!targetKnown) {
                errors.add(new ValidationIssue(
                        "INVALID_TARGET_NODE",
                        "Connection references non-existent target node: " + conn.targetNodeId(),
                        null,
                        conn.id(),
                        Severity.ERROR
                ));
            }

            // E7: Gatilho recebe entrada (self-loop já é E5/E6; null-safe explícito:
            // Set.of().contains(null) lança NPE)
            String targetType = targetKnown ? nodesById.get(conn.targetNodeId()).nodeType() : null;
            if (targetType != null && TRIGGER_TYPES.contains(targetType)) {
                errors.add(new ValidationIssue(
                        "TRIGGER_HAS_INPUT",
                        "Trigger node cannot receive input connections",
                        conn.targetNodeId(),
                        conn.id(),
                        Severity.ERROR
                ));
            }

            if (sourceKnown) {
                outgoingEdges.computeIfAbsent(conn.sourceNodeId(), k -> new ArrayList<>()).add(conn);
            }
        }

        // E4: BFS a partir de gatilhos para detectar nós órfãos
        Set<UUID> reachable = bfsFromTriggers(nodesById, outgoingEdges);
        for (int i = 0; i < nodes.size(); i++) {
            NodeDTO node = nodes.get(i);
            if (node != null && node.id() != null && !reachable.contains(node.id())) {
                errors.add(new ValidationIssue(
                        "ORPHAN_NODE",
                        describeNode(node, i) + " is not reachable from any trigger",
                        node.id(),
                        null,
                        Severity.ERROR
                ));
            }
        }

        // E10: DFS com marcação por cores para detectar TODOS os ciclos
        // (ver detectCycles para a estratégia e a política de reporte)
        Map<UUID, Integer> color = new HashMap<>(); // 0=unvisited, 1=visiting, 2=visited
        for (UUID nodeId : nodesById.keySet()) {
            color.put(nodeId, 0);
        }

        List<UUID> path = new ArrayList<>();
        for (UUID nodeId : nodesById.keySet()) {
            if (color.get(nodeId) == 0) {
                detectCycles(nodeId, color, outgoingEdges, path, nodesById, errors);
            }
        }

        boolean isValid = errors.isEmpty();
        return new ValidationResult(isValid, errors, warnings, versionId, Instant.now());
    }

    /**
     * Identificação determinística de um nó para mensagens de validação:
     * usa o {@code nodeKey} quando presente; para nós sem chave (ou sem id)
     * usa a posição na lista — estável para o mesmo payload e sem depender
     * de {@code id}, que pode ser nulo.
     */
    private static String describeNode(NodeDTO node, int index) {
        String key = node.nodeKey();
        return (key != null && !key.isBlank()) ? "node '" + key + "'" : "node at index " + index;
    }

    /**
     * Valida a configuração de um nó conforme seu tipo (T1-T13).
     */
    @SuppressWarnings("unchecked")
    private void validateNodeConfig(NodeDTO node, List<ValidationIssue> errors) {
        // Guarda null-safe antes do switch
        String nodeType = node.nodeType();
        if (nodeType == null || nodeType.isBlank()) {
            return; // MISSING_NODE_TYPE já foi reportado em validate()
        }

        Map<String, Object> config = node.config() != null ? node.config() : Map.of();

        switch (nodeType) {
            case "manualTrigger":
                // T1: manualTrigger (config vazia é ok, aceita campos extras)
                // Não precisa fazer nada
                break;

            case "webhookTrigger":
                // T2: webhookTrigger (httpMethod obrigatório, valor válido)
                Object httpMethod = config.get("httpMethod");
                if (httpMethod == null) {
                    errors.add(new ValidationIssue(
                            "MISSING_HTTP_METHOD",
                            "webhookTrigger requires 'httpMethod' in config",
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                } else if (!VALID_HTTP_METHODS.contains(httpMethod.toString())) {
                    errors.add(new ValidationIssue(
                            "INVALID_HTTP_METHOD",
                            "webhookTrigger has invalid httpMethod: " + httpMethod + ". Valid methods: " + VALID_HTTP_METHODS,
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                }
                break;

            case "httpRequest":
                // T3: httpRequest
                // url opcional mas se preenchido → regex http(s)
                Object url = config.get("url");
                if (url != null) {
                    String urlStr = url.toString();
                    if (!urlStr.matches("^https?://.+")) {
                        errors.add(new ValidationIssue(
                                "INVALID_URL",
                                "httpRequest has invalid URL: " + urlStr + ". Must start with http:// or https://",
                                node.id(),
                                null,
                                Severity.ERROR
                        ));
                    }
                }

                // httpMethod obrigatório
                Object reqMethod = config.get("httpMethod");
                if (reqMethod == null) {
                    errors.add(new ValidationIssue(
                            "MISSING_HTTP_METHOD",
                            "httpRequest requires 'httpMethod' in config",
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                } else if (!VALID_HTTP_METHODS.contains(reqMethod.toString())) {
                    errors.add(new ValidationIssue(
                            "INVALID_HTTP_METHOD",
                            "httpRequest has invalid httpMethod: " + reqMethod,
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                }

                // timeout inteiro 1-300000
                Object timeout = config.get("timeoutMs");
                if (timeout != null) {
                    try {
                        int timeoutMs = Integer.parseInt(timeout.toString());
                        if (timeoutMs < 1 || timeoutMs > 300000) {
                            errors.add(new ValidationIssue(
                                    "INVALID_TIMEOUT",
                                    "httpRequest timeout must be between 1 and 300000 ms (was " + timeoutMs + ")",
                                    node.id(),
                                    null,
                                    Severity.ERROR
                            ));
                        }
                    } catch (NumberFormatException e) {
                        errors.add(new ValidationIssue(
                                "INVALID_TIMEOUT",
                                "httpRequest timeout must be an integer",
                                node.id(),
                                null,
                                Severity.ERROR
                        ));
                    }
                }

                // headers: max 50, key obrigatório se value preenchido
                Object headersObj = config.get("headers");
                if (headersObj instanceof List<?> headers) {
                    if (headers.size() > 50) {
                        errors.add(new ValidationIssue(
                                "TOO_MANY_HEADERS",
                                "httpRequest has too many headers (max 50), found: " + headers.size(),
                                node.id(),
                                null,
                                Severity.ERROR
                        ));
                    }
                    for (Object h : headers) {
                        if (h instanceof Map<?, ?> header) {
                            Object key = header.get("key");
                            Object value = header.get("value");
                            if (value != null && (key == null || key.toString().isBlank())) {
                                errors.add(new ValidationIssue(
                                        "INVALID_HEADER",
                                        "httpRequest header has value but missing key",
                                        node.id(),
                                        null,
                                        Severity.ERROR
                                ));
                            }
                        }
                    }
                }
                break;

            case "condition":
                // T4: condition (field obrigatório; operator obrigatório; value opcional)
                Object field = config.get("field");
                if (field == null || field.toString().isBlank()) {
                    errors.add(new ValidationIssue(
                            "MISSING_FIELD",
                            "condition requires 'field' in config",
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                }

                Object operator = config.get("operator");
                if (operator == null || operator.toString().isBlank()) {
                    errors.add(new ValidationIssue(
                            "MISSING_OPERATOR",
                            "condition requires 'operator' in config",
                            node.id(),
                            null,
                            Severity.ERROR
                    ));
                }
                break;

            default:
                // Tipo desconhecido já foi tratado em E9
                break;
        }
    }

    /**
     * BFS a partir de todos os gatilhos para determinar nós alcançáveis.
     */
    private Set<UUID> bfsFromTriggers(Map<UUID, NodeDTO> nodesById, Map<UUID, List<ConnectionDTO>> outgoingEdges) {
        Set<UUID> reachable = new HashSet<>();
        Queue<UUID> queue = new ArrayDeque<>();

        // Começar com todos os gatilhos (com guarda null-safe)
        for (NodeDTO node : nodesById.values()) {
            if (node != null && node.nodeType() != null && TRIGGER_TYPES.contains(node.nodeType())) {
                queue.add(node.id());
                reachable.add(node.id());
            }
        }

        while (!queue.isEmpty()) {
            UUID current = queue.remove();
            List<ConnectionDTO> edges = outgoingEdges.get(current);
            if (edges != null) {
                for (ConnectionDTO edge : edges) {
                    UUID target = edge.targetNodeId();
                    if (nodesById.containsKey(target) && !reachable.contains(target)) {
                        reachable.add(target);
                        queue.add(target);
                    }
                }
            }
        }

        return reachable;
    }

    /**
     * DFS com marcação por cores (branco=0, cinza=1, preto=2) que reporta
     * <b>TODOS</b> os ciclos do grafo.
     * <p>
     * Estratégia: cada back-edge — aresta cujo destino ainda está cinza (na
     * pilha de recursão atual) — é um ciclo real e vira uma issue
     * {@code CYCLE_DETECTED} cujo caminho é o sufixo da pilha que vai do
     * destino da back-edge até o nó atual, fechando no destino. Ao contrário
     * da versão anterior que parava no primeiro ciclo ({@code break}), a busca
     * continua após cada back-edge: nós terminados viram pretos e nunca são
     * reprocessados, então ciclos em <b>componentes desconectados</b> também
     * são reportados e nenhuma falha relevante se perde silenciosamente.
     * Cada back-edge é reportada no máximo uma vez; um mesmo componente fortemente
     * conectado pode gerar mais de uma issue (back-edges distintas = ciclos
     * distintos) — os códigos de erro são estáveis: apenas {@code CYCLE_DETECTED}.
     * <p>
     * A profundidade da recursão fica limitada por {@link #MAX_NODES}
     * (fail-fast de tamanho roda antes deste método).
     * <p>
     * Nó sem id ou aresta com destino nulo/inexistente é ignorado aqui (já
     * reportado como {@code INVALID_*_NODE}); nunca gera exceção.
     */
    private void detectCycles(UUID nodeId, Map<UUID, Integer> color,
                              Map<UUID, List<ConnectionDTO>> outgoingEdges,
                              List<UUID> path,
                              Map<UUID, NodeDTO> nodesById,
                              List<ValidationIssue> errors) {
        color.put(nodeId, 1); // visiting
        path.add(nodeId);

        for (ConnectionDTO edge : outgoingEdges.getOrDefault(nodeId, List.of())) {
            UUID neighbor = edge.targetNodeId();
            Integer neighborColor = color.get(neighbor);

            if (neighborColor == null) {
                continue; // Nó não existe ou destino nulo — já reportado como INVALID_TARGET_NODE
            }

            if (neighborColor == 1) {
                // Back-edge para nó na pilha atual → ciclo real; caminho = sufixo da pilha
                int start = path.indexOf(neighbor);
                List<UUID> cyclePath = new ArrayList<>(path.subList(start, path.size()));
                cyclePath.add(neighbor);
                errors.add(new ValidationIssue(
                        "CYCLE_DETECTED",
                        "Cycle detected in graph: " + formatCycle(cyclePath, nodesById),
                        neighbor,
                        null,
                        Severity.ERROR
                ));
            } else if (neighborColor == 0) {
                detectCycles(neighbor, color, outgoingEdges, path, nodesById, errors);
            }
            // preto (2): componente já explorado — nenhuma ação
        }

        path.remove(path.size() - 1); // backtracking da pilha atual
        color.put(nodeId, 2); // visited
    }

    private String formatCycle(List<UUID> cycle, Map<UUID, NodeDTO> nodesById) {
        if (cycle.size() <= 1) {
            return "Cycle with single node";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < cycle.size(); i++) {
            UUID id = cycle.get(i);
            NodeDTO node = nodesById.get(id);
            String key = node != null && node.nodeKey() != null ? node.nodeKey() : String.valueOf(id);
            sb.append(key);
            if (i < cycle.size() - 1) {
                sb.append(" -> ");
            }
        }
        return sb.toString();
    }
}