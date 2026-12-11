package mx.edu.orderflow.orders;

/**
 * Avisa que se creó una orden. La implementación real invoca la Lambda
 * notifications-lambda; si no está configurada, no hace nada.
 */
@FunctionalInterface
public interface OrderNotifier {
    void orderCreated(Order order);
}
