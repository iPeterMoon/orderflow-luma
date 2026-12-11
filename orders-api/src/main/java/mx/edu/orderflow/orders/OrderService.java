package mx.edu.orderflow.orders;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Servicio de negocio encargado de la gestión y almacenamiento en memoria
 * de las órdenes.
 * <p>
 * Contiene métodos sincronizados para garantizar la consistencia. Cada orden
 * nueva se notifica con un {@link OrderNotifier}.
 */
@Service
public class OrderService {
    private final Map<Long, Order> orders = new LinkedHashMap<>();
    private final AtomicLong ids = new AtomicLong(1000);
    private final OrderNotifier notifier;

    public OrderService(OrderNotifier notifier) {
        this.notifier = notifier;
    }

    /**
     * Crea la orden y después avisa a notifications-lambda. La notificación va
     * fuera del bloque sincronizado para no frenar otras peticiones mientras
     * se llama a AWS.
     */
    public Order create(String customerId, BigDecimal total) {
        if (customerId == null || customerId.isBlank())
            throw new IllegalArgumentException("customerId required");
        if (total == null || total.signum() <= 0)
            throw new IllegalArgumentException("total must be positive");
        Order o;
        synchronized (this) {
            long id = ids.incrementAndGet();
            o = new Order(id, customerId, total, OrderStatus.CREATED);
            orders.put(id, o);
        }
        notifier.orderCreated(o);
        return o;
    }

    public synchronized List<Order> list() {
        return new ArrayList<>(orders.values());
    }

    public synchronized Optional<Order> find(long id) {
        return Optional.ofNullable(orders.get(id));
    }

}
