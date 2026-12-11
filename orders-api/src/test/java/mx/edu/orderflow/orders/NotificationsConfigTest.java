package mx.edu.orderflow.orders;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

import org.junit.jupiter.api.Test;

class NotificationsConfigTest {

    private final NotificationsConfig config = new NotificationsConfig();
    private final Order order = new Order(1001, "c-1", new BigDecimal("250"), OrderStatus.CREATED);

    @Test
    void withoutFunctionNameNotificationsAreDisabled() {
        // Act
        var notifier = config.orderNotifier("", "us-east-2");

        // Assert
        assertFalse(notifier instanceof LambdaOrderNotifier);
        assertDoesNotThrow(() -> notifier.orderCreated(order));
    }

    @Test
    void withFunctionNameUsesLambda() {
        // Act
        var notifier = config.orderNotifier("orderflow-notifications-dev", "us-east-2");

        // Assert
        var lambda = assertInstanceOf(LambdaOrderNotifier.class, notifier);
        lambda.close();
    }
}
