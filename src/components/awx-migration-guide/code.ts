export const RESTART_CURL = `$ curl -s -X POST "$KESTRA/api/v1/main/executions/infra.apps/restart_service" \\
    -H "Authorization: Bearer $KESTRA_TOKEN" \\
    -F service=orders-api -F environment=prod -F ticket=OPS-4821`
