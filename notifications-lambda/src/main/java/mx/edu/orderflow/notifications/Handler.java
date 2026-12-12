package mx.edu.orderflow.notifications;

import java.util.Map;

/**
 * Punto de entrada de AWS Lambda.
 * Handler: mx.edu.orderflow.notifications.Handler::handleRequest
 * Evento esperado: {"orderId": "123", "customerId": "c-1"}
 */
public class Handler {
    private final NotificationService service = new NotificationService();

    public Map<String, String> handleRequest(Map<String, String> event) {
        NotificationMessage msg = service.confirmation(event.get("orderId"), event.get("customerId"));
        return Map.of(
                "orderId", msg.orderId(),
                "customerId", String.valueOf(msg.customerId()),
                "message", msg.message());
    }
}
